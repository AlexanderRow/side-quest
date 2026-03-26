import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || 'weekly'
    const limit = parseInt(searchParams.get('limit') || '50')
    const userId = 1
    const db = database()

    let users: any[]

    if (period === 'alltime') {
      users = db.prepare(`
        SELECT id, username, total_xp, level, current_streak,
          ROW_NUMBER() OVER (ORDER BY total_xp DESC) as rank
        FROM users
        ORDER BY total_xp DESC
        LIMIT ?
      `).all(limit)
    } else if (period === 'friends') {
      // Get friends + current user
      users = db.prepare(`
        SELECT u.id, u.username, u.total_xp, u.level, u.current_streak,
          ROW_NUMBER() OVER (ORDER BY u.total_xp DESC) as rank
        FROM users u
        WHERE u.id = ? OR u.id IN (
          SELECT CASE WHEN requester_id = ? THEN addressee_id ELSE requester_id END
          FROM friendships WHERE status = 'accepted' AND (requester_id = ? OR addressee_id = ?)
        )
        ORDER BY u.total_xp DESC
        LIMIT ?
      `).all(userId, userId, userId, userId, limit)
    } else {
      // Weekly - use total_xp as proxy (in a real app you'd track weekly XP separately)
      users = db.prepare(`
        SELECT id, username, total_xp, level, current_streak,
          ROW_NUMBER() OVER (ORDER BY total_xp DESC) as rank
        FROM users
        ORDER BY total_xp DESC
        LIMIT ?
      `).all(limit)
    }

    return NextResponse.json({ users, currentUserId: userId })
  } catch (error) {
    console.error('Error fetching leaderboard:', error)
    return NextResponse.json({ error: 'Failed to fetch leaderboard' }, { status: 500 })
  }
}
