import { NextResponse } from 'next/server'
import { database } from '@/lib/database'

export const dynamic = 'force-dynamic'

// GET /api/notifications — list notifications for current user
export async function GET() {
  try {
    const userId = 1 // TODO: Get from auth
    const db = database()

    const notifications = db.prepare(`
      SELECT
        n.id, n.type, n.from_user_id, n.reference_id, n.message, n.read, n.created_at,
        u.username as from_username, u.level as from_level
      FROM notifications n
      LEFT JOIN users u ON u.id = n.from_user_id
      WHERE n.user_id = ?
      ORDER BY n.created_at DESC
      LIMIT 50
    `).all(userId)

    const unreadCount = db.prepare(`
      SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND read = 0
    `).get(userId) as any

    return NextResponse.json({ notifications, unreadCount: unreadCount.count })
  } catch (error) {
    console.error('Error fetching notifications:', error)
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 })
  }
}
