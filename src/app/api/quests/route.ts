import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'
import { calculateQuestXp } from '@/lib/xp-system'

interface Milestone {
  title: string
  order_index: number
  xp_reward: number
  tasks: {
    title: string
    xp_reward: number
  }[]
}

interface CreateQuestRequest {
  title: string
  description?: string
  category: string
  visibility?: string
  milestones: Milestone[]
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')
    const status = searchParams.get('status')
    const sort = searchParams.get('sort') || 'new'
    const visibility = searchParams.get('visibility') || 'public'
    const time = searchParams.get('time') || 'all'
    const page = parseInt(searchParams.get('page') || '1')
    const limit = 10
    const offset = (page - 1) * limit
    const userId = 1 // TODO: Get from auth

    const db = database()
    
    // Build base query with user info
    let query = `
      SELECT 
        q.*,
        u.username as author_username,
        u.level as author_level,
        COUNT(t.id) as totalTasks,
        COUNT(CASE WHEN t.is_completed = 1 THEN 1 END) as completedTasks
      FROM quests q
      LEFT JOIN users u ON q.user_id = u.id
      LEFT JOIN milestones m ON q.id = m.quest_id
      LEFT JOIN tasks t ON m.id = t.milestone_id
      LEFT JOIN friendships f ON (q.user_id = f.friend_id AND f.user_id = ?)
      WHERE 1=1
    `
    
    const params: any[] = [userId]
    
    // Filter by visibility
    if (visibility === 'public') {
      query += ` AND q.visibility = 'public'`
    } else if (visibility === 'private') {
      query += ` AND q.user_id = ? AND q.visibility = 'private'`
      params.push(userId)
    } else if (visibility === 'all') {
      query += ` AND (q.visibility = 'public' OR q.user_id = ? OR (q.visibility = 'private' AND f.status = 'accepted'))`
      params.push(userId)
    }
    
    // For personal quests (existing functionality)
    if (category === 'my_quests' || status) {
      query += ` AND q.user_id = ?`
      params.push(userId)
    }
    
    if (category && category !== 'All' && category !== 'my_quests') {
      query += ` AND q.category = ?`
      params.push(category)
    }
    
    if (status) {
      query += ` AND q.status = ?`
      params.push(status)
    }

    // Time filter for top sorting
    if (sort === 'top' && time !== 'all') {
      const timeMap: Record<string, number> = {
        today: 1,
        week: 7,
        month: 30
      }
      const days = timeMap[time] || 7
      query += ` AND q.created_at >= datetime('now', '-${days} days')`
    }

    // Rising filter — last 24 hours
    if (sort === 'rising') {
      query += ` AND q.created_at >= datetime('now', '-1 day')`
    }

    query += ` GROUP BY q.id`

    // Sorting
    switch (sort) {
      case 'hot':
        query += ` ORDER BY CAST(q.upvotes + 1 AS REAL) / (((julianday('now') - julianday(q.created_at)) * 24) + 2) DESC`
        break
      case 'top':
        query += ` ORDER BY (q.upvotes - q.downvotes) DESC`
        break
      case 'rising':
        query += ` ORDER BY q.upvotes DESC`
        break
      case 'most_cloned':
        query += ` ORDER BY q.times_cloned DESC`
        break
      case 'new':
      default:
        query += ` ORDER BY q.created_at DESC`
        break
    }
    
    query += ` LIMIT ? OFFSET ?`
    params.push(limit, offset)

    const quests = db.prepare(query).all(...params) as any[]

    const questsWithProgress = quests.map(quest => ({
      ...quest,
      progress: quest.totalTasks > 0 ? (quest.completedTasks / quest.totalTasks) * 100 : 0
    }))

    return NextResponse.json(questsWithProgress)
  } catch (error) {
    console.error('Error fetching quests:', error)
    return NextResponse.json({ error: 'Failed to fetch quests' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: CreateQuestRequest = await request.json()
    const { title, description, category, visibility = 'public', milestones } = body
    
    if (!title || !category || !milestones || milestones.length === 0) {
      return NextResponse.json(
        { error: 'Title, category, and at least one milestone are required' },
        { status: 400 }
      )
    }

    const userId = 1 // TODO: Get from auth
    const db = database()

    // Calculate total XP and coin rewards
    const totalTasks = milestones.reduce((sum, m) => sum + (m.tasks?.length || 0), 0)
    const totalXpReward = calculateQuestXp(title, milestones.length, category)
    const coinReward = Math.floor(totalXpReward * 0.2) // 20% of XP as coins

    // Start transaction
    const insertQuest = db.prepare(`
      INSERT INTO quests (user_id, title, description, category, visibility, total_xp_reward, coin_reward)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)

    const insertMilestone = db.prepare(`
      INSERT INTO milestones (quest_id, title, order_index, xp_reward)
      VALUES (?, ?, ?, ?)
    `)

    const insertTask = db.prepare(`
      INSERT INTO tasks (milestone_id, title, xp_reward)
      VALUES (?, ?, ?)
    `)

    const transaction = db.transaction(() => {
      // Create quest
      const questResult = insertQuest.run(
        userId,
        title,
        description || null,
        category,
        visibility,
        totalXpReward,
        coinReward
      )

      const questId = questResult.lastInsertRowid

      // Create milestones and tasks
      milestones.forEach((milestone, index) => {
        const milestoneResult = insertMilestone.run(
          questId,
          milestone.title,
          milestone.order_index || index + 1,
          milestone.xp_reward || 50
        )

        const milestoneId = milestoneResult.lastInsertRowid

        // Create tasks for this milestone
        if (milestone.tasks && milestone.tasks.length > 0) {
          milestone.tasks.forEach(task => {
            insertTask.run(
              milestoneId,
              task.title,
              task.xp_reward || 15
            )
          })
        }
      })

      return questId
    })

    const questId = transaction()

    // Fetch the created quest with progress data
    const createdQuest = db.prepare(`
      SELECT 
        q.*,
        u.username as author_username,
        u.level as author_level,
        COUNT(t.id) as totalTasks,
        0 as completedTasks
      FROM quests q
      LEFT JOIN users u ON q.user_id = u.id
      LEFT JOIN milestones m ON q.id = m.quest_id
      LEFT JOIN tasks t ON m.id = t.milestone_id
      WHERE q.id = ?
      GROUP BY q.id
    `).get(questId) as any

    const questWithProgress = {
      ...createdQuest,
      progress: 0
    }

    return NextResponse.json(questWithProgress, { status: 201 })
  } catch (error) {
    console.error('Error creating quest:', error)
    return NextResponse.json({ error: 'Failed to create quest' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const questId = searchParams.get('id')

    if (!questId) {
      return NextResponse.json({ error: 'Quest ID is required' }, { status: 400 })
    }

    const userId = 1 // TODO: Get from auth
    const db = database()

    // Verify quest ownership
    const quest = db.prepare(`
      SELECT id FROM quests WHERE id = ? AND user_id = ?
    `).get(questId, userId)

    if (!quest) {
      return NextResponse.json({ error: 'Quest not found' }, { status: 404 })
    }

    // Delete quest (cascades to milestones and tasks)
    const transaction = db.transaction(() => {
      // Delete tasks first
      db.prepare(`
        DELETE FROM tasks 
        WHERE milestone_id IN (
          SELECT id FROM milestones WHERE quest_id = ?
        )
      `).run(questId)

      // Delete milestones
      db.prepare('DELETE FROM milestones WHERE quest_id = ?').run(questId)

      // Delete quest votes
      db.prepare('DELETE FROM quest_votes WHERE quest_id = ?').run(questId)

      // Delete quest clones
      db.prepare('DELETE FROM quest_clones WHERE original_quest_id = ? OR cloned_quest_id = ?').run(questId, questId)

      // Delete quest
      db.prepare('DELETE FROM quests WHERE id = ?').run(questId)
    })

    transaction()

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting quest:', error)
    return NextResponse.json({ error: 'Failed to delete quest' }, { status: 500 })
  }
}