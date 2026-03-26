import { NextRequest, NextResponse } from 'next/server'
import { database, updateChallengeProgress } from '@/lib/database'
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

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const taskId = params.id
    const userId = 1 // TODO: Get from auth

    const db = database()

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
        q.coin_reward as quest_coin_reward,
        q.visibility
      FROM tasks t
      JOIN milestones m ON t.milestone_id = m.id
      JOIN quests q ON m.quest_id = q.id
      WHERE t.id = ? AND (q.user_id = ? OR q.visibility = 'public')
    `).get(taskId, userId) as any

    if (!taskInfo) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    // Allow unchecking tasks even in completed quests (will un-complete the quest)
    // Only block if trying to complete a task in an already completed quest
    // (This shouldn't normally happen since all tasks would already be done)

    // Toggle completion status
    const newCompletedStatus = taskInfo.is_completed ? 0 : 1

    // Start transaction for all updates
    const transaction = db.transaction(() => {
      let xpGained = 0
      let coinsGained = 0
      let milestoneCompleted = false
      let questCompleted = false

      // Update task
      const completedAt = newCompletedStatus === 1 ? new Date().toISOString() : null
      db.prepare(`
        UPDATE tasks 
        SET is_completed = ?, completed_at = ?
        WHERE id = ?
      `).run(newCompletedStatus, completedAt, taskId)

      // Award or remove XP for task completion
      if (newCompletedStatus === 1 && taskInfo.is_completed === 0) {
        // Task was completed
        xpGained += taskInfo.xp_reward
        coinsGained += Math.floor(taskInfo.xp_reward * 0.1) // 10% of XP as coins
      } else if (newCompletedStatus === 0 && taskInfo.is_completed === 1) {
        // Task was uncompleted
        xpGained -= taskInfo.xp_reward
        coinsGained -= Math.floor(taskInfo.xp_reward * 0.1)
      }

      // Check if milestone should be completed or uncompleted
      const milestoneTasksStatus = db.prepare(`
        SELECT 
          COUNT(*) as total_tasks,
          COUNT(CASE WHEN is_completed = 1 THEN 1 END) as completed_tasks
        FROM tasks
        WHERE milestone_id = ?
      `).get(taskInfo.milestone_id) as any

      const shouldCompleteMilestone = milestoneTasksStatus.completed_tasks === milestoneTasksStatus.total_tasks && milestoneTasksStatus.total_tasks > 0
      const shouldUncompleteMilestone = milestoneTasksStatus.completed_tasks < milestoneTasksStatus.total_tasks

      // Update milestone completion status
      if (shouldCompleteMilestone && taskInfo.milestone_completed === 0) {
        db.prepare(`
          UPDATE milestones 
          SET is_completed = 1, completed_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(taskInfo.milestone_id)

        milestoneCompleted = true
        xpGained += taskInfo.milestone_xp_reward
        coinsGained += Math.floor(taskInfo.milestone_xp_reward * 0.1)
      } else if (shouldUncompleteMilestone && taskInfo.milestone_completed === 1) {
        db.prepare(`
          UPDATE milestones 
          SET is_completed = 0, completed_at = NULL
          WHERE id = ?
        `).run(taskInfo.milestone_id)

        xpGained -= taskInfo.milestone_xp_reward
        coinsGained -= Math.floor(taskInfo.milestone_xp_reward * 0.1)
      }

      // Check if quest should be completed or uncompleted
      const questProgress = db.prepare(`
        SELECT 
          COUNT(m.id) as total_milestones,
          COUNT(CASE WHEN m.is_completed = 1 THEN 1 END) as completed_milestones
        FROM milestones m
        WHERE m.quest_id = ?
      `).get(taskInfo.quest_id) as any

      const shouldCompleteQuest = questProgress.completed_milestones === questProgress.total_milestones && questProgress.total_milestones > 0
      const shouldUncompleteQuest = questProgress.completed_milestones < questProgress.total_milestones

      // Update quest completion status (only for own quests)
      if (taskInfo.user_id === userId) {
        if (shouldCompleteQuest && taskInfo.quest_status !== 'completed') {
          db.prepare(`
            UPDATE quests 
            SET status = 'completed', completed_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).run(taskInfo.quest_id)

          questCompleted = true
          xpGained += taskInfo.quest_xp_reward
          coinsGained += taskInfo.quest_coin_reward
        } else if (shouldUncompleteQuest && taskInfo.quest_status === 'completed') {
          db.prepare(`
            UPDATE quests 
            SET status = 'active', completed_at = NULL
            WHERE id = ?
          `).run(taskInfo.quest_id)

          xpGained -= taskInfo.quest_xp_reward
          coinsGained -= taskInfo.quest_coin_reward
        }
      }

      // Update user stats if XP was gained or lost
      if (xpGained !== 0) {
        const currentUser = db.prepare(`
          SELECT total_xp, level, coins, current_streak FROM users WHERE id = ?
        `).get(userId) as any

        const newTotalXp = Math.max(0, currentUser.total_xp + xpGained)
        const newLevel = calculateLevel(newTotalXp)
        const newCoins = Math.max(0, currentUser.coins + coinsGained)

        // Bonus coins for leveling up
        let levelUpBonus = 0
        if (newLevel > currentUser.level) {
          levelUpBonus = (newLevel - currentUser.level) * 25 // 25 coins per level
        }

        db.prepare(`
          UPDATE users 
          SET total_xp = ?, level = ?, coins = ?, last_active_date = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(newTotalXp, newLevel, newCoins + levelUpBonus, userId)

        return {
          xpGained,
          coinsGained: coinsGained + levelUpBonus,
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

    // Update challenge progress after successful task toggle
    if (newCompletedStatus === 1) {
      try {
        const db2 = database()
        updateChallengeProgress(db2, userId, 'tasks_completed', 1)
        if (result.xpGained > 0) {
          updateChallengeProgress(db2, userId, 'xp_earned', result.xpGained)
        }
        if (result.questCompleted) {
          updateChallengeProgress(db2, userId, 'quests_completed', 1)
        }
        // Update streak challenge progress
        updateChallengeProgress(db2, userId, 'streak_days', 0)
      } catch (e) {
        console.error('Error updating challenge progress:', e)
      }
    }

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
    console.error('Error toggling task:', error)
    return NextResponse.json({ error: 'Failed to toggle task' }, { status: 500 })
  }
}