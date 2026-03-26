import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const originalQuestId = params.id
    const userId = 1 // TODO: Get from auth

    const db = database()

    // Get original quest with milestones and tasks
    const originalQuest = db.prepare(`
      SELECT * FROM quests WHERE id = ? AND visibility = 'public'
    `).get(originalQuestId) as any

    if (!originalQuest) {
      return NextResponse.json({ error: 'Quest not found or not public' }, { status: 404 })
    }

    // Can't clone your own quest
    if (originalQuest.user_id === userId) {
      return NextResponse.json({ error: 'Cannot clone your own quest' }, { status: 400 })
    }

    // Get milestones
    const milestones = db.prepare(`
      SELECT * FROM milestones 
      WHERE quest_id = ? 
      ORDER BY order_index ASC
    `).all(originalQuestId) as any[]

    // Get tasks for each milestone
    const milestonesWithTasks = milestones.map(milestone => {
      const tasks = db.prepare(`
        SELECT * FROM tasks 
        WHERE milestone_id = ? 
        ORDER BY id ASC
      `).all(milestone.id) as any[]

      return {
        ...milestone,
        tasks
      }
    })

    // Start transaction to clone everything
    const transaction = db.transaction(() => {
      // Create cloned quest
      const clonedQuest = db.prepare(`
        INSERT INTO quests (
          user_id, title, description, category, status, 
          visibility, total_xp_reward, coin_reward
        )
        VALUES (?, ?, ?, ?, 'active', 'private', ?, ?)
      `).run(
        userId,
        originalQuest.title,
        originalQuest.description,
        originalQuest.category,
        originalQuest.total_xp_reward,
        originalQuest.coin_reward
      )

      const clonedQuestId = clonedQuest.lastInsertRowid

      // Clone milestones and tasks
      milestonesWithTasks.forEach(milestone => {
        const clonedMilestone = db.prepare(`
          INSERT INTO milestones (quest_id, title, order_index, xp_reward, is_completed)
          VALUES (?, ?, ?, ?, 0)
        `).run(
          clonedQuestId,
          milestone.title,
          milestone.order_index,
          milestone.xp_reward
        )

        const clonedMilestoneId = clonedMilestone.lastInsertRowid

        // Clone tasks
        milestone.tasks.forEach((task: any) => {
          db.prepare(`
            INSERT INTO tasks (milestone_id, title, xp_reward, is_completed)
            VALUES (?, ?, ?, 0)
          `).run(
            clonedMilestoneId,
            task.title,
            task.xp_reward
          )
        })
      })

      // Increment times_cloned on original quest
      db.prepare(`
        UPDATE quests 
        SET times_cloned = times_cloned + 1 
        WHERE id = ?
      `).run(originalQuestId)

      // Record the clone relationship
      db.prepare(`
        INSERT INTO quest_clones (original_quest_id, cloned_by_user_id, cloned_quest_id)
        VALUES (?, ?, ?)
      `).run(originalQuestId, userId, clonedQuestId)

      return clonedQuestId
    })

    const clonedQuestId = transaction()

    // Fetch the complete cloned quest
    const clonedQuestWithDetails = db.prepare(`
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
    `).get(clonedQuestId) as any

    const questWithProgress = {
      ...clonedQuestWithDetails,
      progress: 0
    }

    return NextResponse.json(questWithProgress, { status: 201 })
  } catch (error) {
    console.error('Error cloning quest:', error)
    return NextResponse.json({ error: 'Failed to clone quest' }, { status: 500 })
  }
}