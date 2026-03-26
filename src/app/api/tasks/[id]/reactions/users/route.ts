import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'

// GET /api/tasks/[id]/reactions/users - Get users who reacted to a task
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const taskId = parseInt(params.id)
    if (isNaN(taskId)) {
      return NextResponse.json({ error: 'Invalid task ID' }, { status: 400 })
    }

    const db = database()

    const reactors = db.prepare(`
      SELECT r.type, u.id as user_id, u.username, u.level
      FROM reactions r
      JOIN users u ON r.user_id = u.id
      WHERE r.task_id = ?
      ORDER BY r.created_at DESC
    `).all(taskId) as any[]

    return NextResponse.json({ reactors })
  } catch (error) {
    console.error('Error fetching reaction users:', error)
    return NextResponse.json({ error: 'Failed to fetch' }, { status: 500 })
  }
}
