import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'
import { calculateQuestXp } from '@/lib/xp-system'

interface Task {
  title: string
  xp_reward: number
}

interface Milestone {
  title: string
  order_index: number
  xp_reward: number
  tasks: Task[]
}

interface CreateQuestRequest {
  title: string
  description?: string
  category: string
  milestones: Milestone[]
}

export async function POST(request: NextRequest) {
  try {
    const body: CreateQuestRequest = await request.json()
    const { title, description, category, milestones } = body
    
    if (!title || !category || !milestones || milestones.length === 0) {
      return NextResponse.json(
        { error: 'Title, category, and at least one milestone are required' },
        { status: 400 }
      )
    }

    // Validate at least 1 milestone has at least 1 task
    const hasValidMilestone = milestones.some(m => m.tasks && m.tasks.length > 0)
    if (!hasValidMilestone) {
      return NextResponse.json(
        { error: 'At least one milestone must have at least one task' },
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
    const transaction = db.transaction(() => {
      // Create quest
      const insertQuest = db.prepare(`
        INSERT INTO quests (user_id, title, description, category, status, visibility, total_xp_reward, coin_reward)
        VALUES (?, ?, ?, ?, 'active', 'private', ?, ?)
      `)

      const questResult = insertQuest.run(
        userId,
        title,
        description || null,
        category,
        totalXpReward,
        coinReward
      )

      const questId = questResult.lastInsertRowid

      // Create milestones and tasks
      const insertMilestone = db.prepare(`
        INSERT INTO milestones (quest_id, title, order_index, xp_reward, is_completed)
        VALUES (?, ?, ?, ?, 0)
      `)

      const insertTask = db.prepare(`
        INSERT INTO tasks (milestone_id, title, xp_reward, is_completed)
        VALUES (?, ?, ?, 0)
      `)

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

    return NextResponse.json({ success: true, questId }, { status: 201 })
  } catch (error) {
    console.error('Error creating quest:', error)
    return NextResponse.json({ error: 'Failed to create quest' }, { status: 500 })
  }
}