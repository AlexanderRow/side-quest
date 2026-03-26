import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'
import { calculateLevel } from '@/lib/xp-system'

interface TaskCompletionResult {
  success: boolean
  task: any
  milestone: any
  quest: any
  xpGained: number
  leveledUp: boolean
  newLevel: number
  coinsGained: number
  milestoneCompleted: boolean
  questCompleted: boolean
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const taskId = params.id
    const userId = 1 // TODO: Get from auth
    const body = await request.json()
    const { is_completed, shared_to_feed } = body

    const db = database()

    // Handle shared_to_feed update only
    if (shared_to_feed !== undefined && is_completed === undefined) {
      db.prepare('UPDATE tasks SET shared_to_feed = ? WHERE id = ?')
        .run(shared_to_feed ? 1 : 0, taskId)
      return NextResponse.json({ success: true })
    }

    // Get task with milestone and quest info
    const taskInfo = db.prepare(`
      SELECT 
        t.*,
        m.id as milestone_id,
        m.title as milestone_title,
        m.quest_id,
        m.is_completed as milestone_completed,
        m.xp_reward as milestone_xp_reward,
        q.title as quest_title,
        q.user_id,
        q.status as quest_status,
        q.total_xp_reward as quest_xp_reward,
        q.coin_reward as quest_coin_reward
      FROM tasks t
      JOIN milestones m ON t.milestone_id = m.id
      JOIN quests q ON m.quest_id = q.id
      WHERE t.id = ? AND q.user_id = ?
    `).get(taskId, userId) as any

    if (!taskInfo) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    if (taskInfo.quest_status === 'completed') {
      return NextResponse.json({ error: 'Cannot modify tasks in completed quest' }, { status: 400 })
    }

    // Start transaction for all updates
    const transaction = db.transaction(() => {
      let xpGained = 0
      let coinsGained = 0
      let milestoneCompleted = false
      let questCompleted = false

      // Update task
      const completedAt = is_completed ? new Date().toISOString() : null
      db.prepare(`
        UPDATE tasks 
        SET is_completed = ?, completed_at = ?
        WHERE id = ?
      `).run(is_completed, completedAt, taskId)

      // Award XP for task completion
      if (is_completed && !taskInfo.is_completed) {
        xpGained += taskInfo.xp_reward
        coinsGained += Math.floor(taskInfo.xp_reward * 0.1) // 10% of XP as coins
      }

      // Check if milestone should be completed
      const milestoneTasksStatus = db.prepare(`
        SELECT 
          COUNT(*) as total_tasks,
          COUNT(CASE WHEN is_completed = 1 THEN 1 END) as completed_tasks
        FROM tasks
        WHERE milestone_id = ?
      `).get(taskInfo.milestone_id) as any

      const shouldCompleteMilestone = milestoneTasksStatus.completed_tasks === milestoneTasksStatus.total_tasks && milestoneTasksStatus.total_tasks > 0

      // Update milestone if all tasks are completed
      if (shouldCompleteMilestone && !taskInfo.milestone_completed) {
        db.prepare(`
          UPDATE milestones 
          SET is_completed = 1, completed_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(taskInfo.milestone_id)

        milestoneCompleted = true
        xpGained += taskInfo.milestone_xp_reward
        coinsGained += Math.floor(taskInfo.milestone_xp_reward * 0.1)
      }

      // Check if quest should be completed
      const questProgress = db.prepare(`
        SELECT 
          COUNT(m.id) as total_milestones,
          COUNT(CASE WHEN m.is_completed = 1 THEN 1 END) as completed_milestones
        FROM milestones m
        WHERE m.quest_id = ?
      `).get(taskInfo.quest_id) as any

      const shouldCompleteQuest = questProgress.completed_milestones === questProgress.total_milestones && questProgress.total_milestones > 0

      // Update quest if all milestones are completed
      if (shouldCompleteQuest && taskInfo.quest_status !== 'completed') {
        db.prepare(`
          UPDATE quests 
          SET status = 'completed', completed_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(taskInfo.quest_id)

        questCompleted = true
        xpGained += taskInfo.quest_xp_reward
        coinsGained += taskInfo.quest_coin_reward
      }

      // Update user stats if XP was gained
      if (xpGained > 0) {
        const currentUser = db.prepare(`
          SELECT total_xp, level, coins, current_streak FROM users WHERE id = ?
        `).get(userId) as any

        const newTotalXp = currentUser.total_xp + xpGained
        const newLevel = calculateLevel(newTotalXp)
        const newCoins = currentUser.coins + coinsGained

        // Bonus coins for leveling up
        if (newLevel > currentUser.level) {
          coinsGained += (newLevel - currentUser.level) * 25 // 25 coins per level
        }

        db.prepare(`
          UPDATE users 
          SET total_xp = ?, level = ?, coins = ?, last_active_date = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(newTotalXp, newLevel, currentUser.coins + coinsGained, userId)

        return {
          xpGained,
          coinsGained,
          newLevel,
          leveledUp: newLevel > currentUser.level,
          milestoneCompleted,
          questCompleted
        }
      }

      return {
        xpGained: 0,
        coinsGained: 0,
        newLevel: taskInfo.level,
        leveledUp: false,
        milestoneCompleted,
        questCompleted
      }
    })

    const result = transaction()

    // Get updated task info
    const updatedTask = db.prepare(`
      SELECT 
        t.*,
        m.title as milestone_title,
        q.title as quest_title
      FROM tasks t
      JOIN milestones m ON t.milestone_id = m.id
      JOIN quests q ON m.quest_id = q.id
      WHERE t.id = ?
    `).get(taskId) as any

    const response: TaskCompletionResult = {
      success: true,
      task: updatedTask,
      milestone: {
        id: taskInfo.milestone_id,
        title: taskInfo.milestone_title,
        completed: result.milestoneCompleted
      },
      quest: {
        id: taskInfo.quest_id,
        title: taskInfo.quest_title,
        completed: result.questCompleted
      },
      xpGained: result.xpGained,
      leveledUp: result.leveledUp,
      newLevel: result.newLevel,
      coinsGained: result.coinsGained,
      milestoneCompleted: result.milestoneCompleted,
      questCompleted: result.questCompleted
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Error updating task:', error)
    return NextResponse.json({ error: 'Failed to update task' }, { status: 500 })
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const taskId = params.id
    const userId = 1 // TODO: Get from auth

    const db = database()

    const task = db.prepare(`
      SELECT 
        t.*,
        m.title as milestone_title,
        m.quest_id,
        q.title as quest_title,
        q.user_id
      FROM tasks t
      JOIN milestones m ON t.milestone_id = m.id
      JOIN quests q ON m.quest_id = q.id
      WHERE t.id = ? AND q.user_id = ?
    `).get(taskId, userId) as any

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, task })
  } catch (error) {
    console.error('Error fetching task:', error)
    return NextResponse.json({ error: 'Failed to fetch task' }, { status: 500 })
  }
}