import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const questId = params.id
    const userId = 1 // TODO: Get from auth

    const db = database()

    // Get quest details
    const quest = db.prepare(`
      SELECT * FROM quests
      WHERE id = ? AND user_id = ?
    `).get(questId, userId) as any

    if (!quest) {
      return NextResponse.json({ error: 'Quest not found' }, { status: 404 })
    }

    // Get milestones with tasks
    const milestones = db.prepare(`
      SELECT 
        m.*,
        COUNT(t.id) as total_tasks,
        COUNT(CASE WHEN t.is_completed = 1 THEN 1 END) as completed_tasks
      FROM milestones m
      LEFT JOIN tasks t ON m.id = t.milestone_id
      WHERE m.quest_id = ?
      GROUP BY m.id
      ORDER BY m.order_index ASC
    `).all(questId) as any[]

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

    // Calculate overall progress
    const totalTasks = milestonesWithTasks.reduce((sum, m) => sum + m.tasks.length, 0)
    const completedTasks = milestonesWithTasks.reduce((sum, m) => 
      sum + m.tasks.filter((t: any) => t.is_completed).length, 0
    )
    const progressPercentage = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0

    // Calculate earned XP
    const earnedXp = milestonesWithTasks.reduce((sum, m) => {
      const taskXp = m.tasks.filter((t: any) => t.is_completed).reduce((taskSum: number, t: any) => taskSum + t.xp_reward, 0)
      const milestoneXp = m.is_completed ? m.xp_reward : 0
      return sum + taskXp + milestoneXp
    }, 0)

    const questWithDetails = {
      ...quest,
      milestones: milestonesWithTasks,
      progress: {
        total_tasks: totalTasks,
        completed_tasks: completedTasks,
        total_milestones: milestones.length,
        completed_milestones: milestones.filter(m => m.is_completed).length,
        progress_percentage: progressPercentage,
        earned_xp: earnedXp
      }
    }

    return NextResponse.json(questWithDetails)
  } catch (error) {
    console.error('Error fetching quest details:', error)
    return NextResponse.json({ error: 'Failed to fetch quest details' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const questId = params.id
    const userId = 1 // TODO: Get from auth
    const { status, completed_at } = await request.json()

    const db = database()

    // Verify quest ownership
    const quest = db.prepare(`
      SELECT id FROM quests WHERE id = ? AND user_id = ?
    `).get(questId, userId)

    if (!quest) {
      return NextResponse.json({ error: 'Quest not found' }, { status: 404 })
    }

    // Update quest status
    const updateQuest = db.prepare(`
      UPDATE quests 
      SET status = ?, completed_at = ?
      WHERE id = ?
    `)

    updateQuest.run(status, completed_at, questId)

    // If completing the quest, award XP and coins
    if (status === 'completed') {
      const questDetails = db.prepare(`
        SELECT total_xp_reward, coin_reward FROM quests WHERE id = ?
      `).get(questId) as any

      // Update user stats
      const user = db.prepare(`
        SELECT total_xp, level, coins FROM users WHERE id = ?
      `).get(userId) as any

      if (user && questDetails) {
        const newTotalXp = user.total_xp + questDetails.total_xp_reward
        const newLevel = Math.floor(Math.sqrt(newTotalXp / 100))
        const newCoins = user.coins + questDetails.coin_reward

        db.prepare(`
          UPDATE users 
          SET total_xp = ?, level = ?, coins = ?, last_active_date = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(newTotalXp, newLevel, newCoins, userId)
      }
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error updating quest:', error)
    return NextResponse.json({ error: 'Failed to update quest' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const questId = params.id
    const userId = 1 // TODO: Get from auth

    const db = database()

    // Verify quest ownership
    const quest = db.prepare(`
      SELECT id FROM quests WHERE id = ? AND user_id = ?
    `).get(questId, userId)

    if (!quest) {
      return NextResponse.json({ error: 'Quest not found' }, { status: 404 })
    }

    // Delete quest and related data (cascade)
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