import { NextRequest, NextResponse } from 'next/server'
import { database, createNotification } from '@/lib/database'

// PATCH /api/friends/[id] — accept or decline request
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = 1 // TODO: Get from auth
    const { id } = await params
    const friendshipId = parseInt(id)
    const { action } = await request.json()

    if (!['accept', 'decline'].includes(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    const db = database()

    // Verify this request is addressed to the current user
    const friendship = db.prepare(`
      SELECT * FROM friendships WHERE id = ? AND addressee_id = ? AND status = 'pending'
    `).get(friendshipId, userId) as any

    if (!friendship) {
      return NextResponse.json({ error: 'Friend request not found' }, { status: 404 })
    }

    const newStatus = action === 'accept' ? 'accepted' : 'declined'
    db.prepare('UPDATE friendships SET status = ? WHERE id = ?').run(newStatus, friendshipId)

    // Notify requester if accepted
    if (action === 'accept') {
      const user = db.prepare('SELECT username FROM users WHERE id = ?').get(userId) as any
      createNotification(
        friendship.requester_id,
        'friend_accepted',
        userId,
        `${user.username} accepted your friend request`,
        friendshipId
      )
    }

    return NextResponse.json({ success: true, status: newStatus })
  } catch (error) {
    console.error('Error updating friend request:', error)
    return NextResponse.json({ error: 'Failed to update friend request' }, { status: 500 })
  }
}

// DELETE /api/friends/[id] — unfriend
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = 1 // TODO: Get from auth
    const { id } = await params
    const friendshipId = parseInt(id)
    const db = database()

    // Verify the user is part of this friendship
    const friendship = db.prepare(`
      SELECT * FROM friendships
      WHERE id = ? AND (requester_id = ? OR addressee_id = ?)
    `).get(friendshipId, userId, userId) as any

    if (!friendship) {
      return NextResponse.json({ error: 'Friendship not found' }, { status: 404 })
    }

    db.prepare('DELETE FROM friendships WHERE id = ?').run(friendshipId)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error removing friend:', error)
    return NextResponse.json({ error: 'Failed to remove friend' }, { status: 500 })
  }
}
