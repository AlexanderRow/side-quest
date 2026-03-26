import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'

export async function GET(request: NextRequest) {
  try {
    const db = database()
    
    // Get user profile data
    const user = db.prepare(`
      SELECT * FROM users WHERE id = 1
    `).get() as any

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get user's quests with progress
    const quests = db.prepare(`
      SELECT 
        q.*,
        COUNT(t.id) as totalTasks,
        COUNT(CASE WHEN t.is_completed = 1 THEN 1 END) as completedTasks
      FROM quests q
      LEFT JOIN milestones m ON q.id = m.quest_id
      LEFT JOIN tasks t ON m.id = t.milestone_id
      WHERE q.user_id = 1
      GROUP BY q.id
      ORDER BY q.created_at DESC
    `).all() as any[]

    // Calculate progress for each quest
    const questsWithProgress = quests.map(quest => ({
      ...quest,
      progress: quest.totalTasks > 0 ? Math.round((quest.completedTasks / quest.totalTasks) * 100) : 0
    }))

    return NextResponse.json({
      user,
      quests: questsWithProgress
    })
  } catch (error) {
    console.error('Error fetching profile data:', error)
    return NextResponse.json({ error: 'Failed to fetch profile data' }, { status: 500 })
  }
}