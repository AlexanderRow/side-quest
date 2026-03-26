import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'

export async function GET(request: NextRequest) {
  try {
    const db = database()
    
    // Get user stats
    const userStats = db.prepare(`
      SELECT 
        id,
        username,
        total_xp,
        level,
        coins,
        current_streak,
        streak_shields,
        last_active_date,
        created_at
      FROM users 
      WHERE id = 1
    `).get() as any

    if (!userStats) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get quest completion stats
    const questStats = db.prepare(`
      SELECT 
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_quests,
        COUNT(*) as total_quests,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_quests
      FROM quests 
      WHERE user_id = 1
    `).get() as any

    // Get task completion stats
    const taskStats = db.prepare(`
      SELECT 
        COUNT(CASE WHEN t.is_completed = 1 THEN 1 END) as completed_tasks,
        COUNT(*) as total_tasks
      FROM tasks t
      JOIN milestones m ON t.milestone_id = m.id
      JOIN quests q ON m.quest_id = q.id
      WHERE q.user_id = 1
    `).get() as any

    // Get badge count
    const badgeCount = db.prepare(`
      SELECT COUNT(*) as earned_badges
      FROM user_badges
      WHERE user_id = 1
    `).get() as any

    // Calculate longest streak (for now, use current streak)
    const longestStreak = userStats.current_streak

    const stats = {
      user: userStats,
      quests: {
        completed: questStats.completed_quests || 0,
        active: questStats.active_quests || 0,
        total: questStats.total_quests || 0
      },
      tasks: {
        completed: taskStats.completed_tasks || 0,
        total: taskStats.total_tasks || 0
      },
      badges: {
        earned: badgeCount.earned_badges || 0
      },
      streaks: {
        current: userStats.current_streak || 0,
        longest: longestStreak || 0
      }
    }

    return NextResponse.json(stats)
  } catch (error) {
    console.error('Error fetching user stats:', error)
    return NextResponse.json({ error: 'Failed to fetch user stats' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { total_xp, level, coins, current_streak } = await request.json()
    const db = database()

    const updateUser = db.prepare(`
      UPDATE users 
      SET total_xp = ?, level = ?, coins = ?, current_streak = ?, last_active_date = CURRENT_TIMESTAMP
      WHERE id = 1
    `)

    updateUser.run(total_xp, level, coins, current_streak)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error updating user stats:', error)
    return NextResponse.json({ error: 'Failed to update user stats' }, { status: 500 })
  }
}