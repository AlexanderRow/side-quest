import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'

// PATCH /api/notifications/[id]/read — mark single as read
export async function PATCH(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = 1 // TODO: Get from auth
    const { id } = await params
    const notificationId = parseInt(id)
    const db = database()

    db.prepare('UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?')
      .run(notificationId, userId)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error marking notification as read:', error)
    return NextResponse.json({ error: 'Failed to mark notification as read' }, { status: 500 })
  }
}
