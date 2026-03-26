import { NextResponse } from 'next/server'
import { database } from '@/lib/database'

// GET /api/friends/requests — list pending incoming requests
export async function GET() {
  try {
    const userId = 1 // TODO: Get from auth
    const db = database()

    const requests = db.prepare(`
      SELECT
        f.id as friendship_id,
        f.created_at,
        u.id as user_id,
        u.username,
        u.level,
        u.total_xp,
        u.current_streak
      FROM friendships f
      JOIN users u ON u.id = f.requester_id
      WHERE f.addressee_id = ? AND f.status = 'pending'
      ORDER BY f.created_at DESC
    `).all(userId)

    return NextResponse.json(requests)
  } catch (error) {
    console.error('Error fetching friend requests:', error)
    return NextResponse.json({ error: 'Failed to fetch friend requests' }, { status: 500 })
  }
}
