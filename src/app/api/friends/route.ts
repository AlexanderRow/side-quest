import { NextRequest, NextResponse } from 'next/server'
import { database, createNotification } from '@/lib/database'

// GET /api/friends — list current user's friends (accepted friendships)
export async function GET() {
  try {
    const userId = 1 // TODO: Get from auth
    const db = database()

    const friends = db.prepare(`
      SELECT
        u.id, u.username, u.level, u.current_streak, u.total_xp, u.last_active_date,
        f.id as friendship_id, f.created_at as friends_since
      FROM friendships f
      JOIN users u ON (
        CASE
          WHEN f.requester_id = ? THEN u.id = f.addressee_id
          WHEN f.addressee_id = ? THEN u.id = f.requester_id
        END
      )
      WHERE (f.requester_id = ? OR f.addressee_id = ?)
        AND f.status = 'accepted'
      ORDER BY u.username ASC
    `).all(userId, userId, userId, userId)

    return NextResponse.json(friends)
  } catch (error) {
    console.error('Error fetching friends:', error)
    return NextResponse.json({ error: 'Failed to fetch friends' }, { status: 500 })
  }
}

// POST /api/friends — send friend request
export async function POST(request: NextRequest) {
  try {
    const userId = 1 // TODO: Get from auth
    const { addressee_id } = await request.json()

    if (!addressee_id || addressee_id === userId) {
      return NextResponse.json({ error: 'Invalid user' }, { status: 400 })
    }

    const db = database()

    // Check if friendship already exists in either direction
    const existing = db.prepare(`
      SELECT * FROM friendships
      WHERE (requester_id = ? AND addressee_id = ?)
         OR (requester_id = ? AND addressee_id = ?)
    `).get(userId, addressee_id, addressee_id, userId) as any

    if (existing) {
      if (existing.status === 'declined') {
        // Allow re-requesting after decline
        db.prepare(`UPDATE friendships SET status = 'pending', requester_id = ?, addressee_id = ? WHERE id = ?`)
          .run(userId, addressee_id, existing.id)
      } else {
        return NextResponse.json({ error: 'Friendship already exists', status: existing.status }, { status: 409 })
      }
    } else {
      db.prepare(`INSERT INTO friendships (requester_id, addressee_id, status) VALUES (?, ?, 'pending')`)
        .run(userId, addressee_id)
    }

    // Create notification for addressee
    const user = db.prepare('SELECT username FROM users WHERE id = ?').get(userId) as any
    createNotification(
      addressee_id,
      'friend_request',
      userId,
      `${user.username} sent you a friend request`
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error sending friend request:', error)
    return NextResponse.json({ error: 'Failed to send friend request' }, { status: 500 })
  }
}
