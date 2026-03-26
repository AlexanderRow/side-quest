import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'

// GET /api/users/search?q=name — search users by name
export async function GET(request: NextRequest) {
  try {
    const userId = 1 // TODO: Get from auth
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q') || ''

    if (query.length < 1) {
      return NextResponse.json([])
    }

    const db = database()

    const users = db.prepare(`
      SELECT
        u.id, u.username, u.level, u.total_xp, u.current_streak,
        (
          SELECT f.status FROM friendships f
          WHERE (f.requester_id = ? AND f.addressee_id = u.id)
             OR (f.requester_id = u.id AND f.addressee_id = ?)
          LIMIT 1
        ) as friendship_status,
        (
          SELECT f.id FROM friendships f
          WHERE (f.requester_id = ? AND f.addressee_id = u.id)
             OR (f.requester_id = u.id AND f.addressee_id = ?)
          LIMIT 1
        ) as friendship_id,
        (
          SELECT f.requester_id FROM friendships f
          WHERE (f.requester_id = ? AND f.addressee_id = u.id)
             OR (f.requester_id = u.id AND f.addressee_id = ?)
          LIMIT 1
        ) as requester_id
      FROM users u
      WHERE u.id != ? AND u.username LIKE ?
      ORDER BY u.username ASC
      LIMIT 20
    `).all(userId, userId, userId, userId, userId, userId, userId, `%${query}%`)

    return NextResponse.json(users)
  } catch (error) {
    console.error('Error searching users:', error)
    return NextResponse.json({ error: 'Failed to search users' }, { status: 500 })
  }
}
