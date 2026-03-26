import { NextResponse } from 'next/server'
import { database } from '@/lib/database'

// PATCH /api/notifications/read — mark all as read
export async function PATCH() {
  try {
    const userId = 1 // TODO: Get from auth
    const db = database()

    db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ? AND read = 0').run(userId)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error marking notifications as read:', error)
    return NextResponse.json({ error: 'Failed to mark notifications as read' }, { status: 500 })
  }
}
