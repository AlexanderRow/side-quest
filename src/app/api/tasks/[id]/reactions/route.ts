import { NextRequest, NextResponse } from 'next/server'
import { database, createNotification } from '@/lib/database'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const taskId = parseInt(params.id)
    if (isNaN(taskId)) {
      return NextResponse.json({ error: 'Invalid task ID' }, { status: 400 })
    }

    const userId = 1 // TODO: Get from auth
    const { type } = await request.json()

    if (!['fire', 'clap', 'star'].includes(type)) {
      return NextResponse.json({ error: 'Invalid reaction type' }, { status: 400 })
    }

    const db = database()

    // Toggle: check if reaction exists
    const existing = db.prepare(
      'SELECT id FROM reactions WHERE user_id = ? AND task_id = ? AND type = ?'
    ).get(userId, taskId, type) as any

    if (existing) {
      db.prepare('DELETE FROM reactions WHERE id = ?').run(existing.id)
    } else {
      db.prepare(
        'INSERT INTO reactions (user_id, task_id, type) VALUES (?, ?, ?)'
      ).run(userId, taskId, type)

      // Notify task owner about the reaction
      const taskOwner = db.prepare(`
        SELECT q.user_id, u.username as reactor_name, t.title as task_title
        FROM tasks t
        JOIN milestones m ON t.milestone_id = m.id
        JOIN quests q ON m.quest_id = q.id
        CROSS JOIN users u ON u.id = ?
        WHERE t.id = ?
      `).get(userId, taskId) as any

      if (taskOwner && taskOwner.user_id !== userId) {
        const emoji = type === 'fire' ? '🔥' : type === 'clap' ? '👏' : '⭐'
        createNotification(
          taskOwner.user_id,
          'reaction',
          userId,
          `${taskOwner.reactor_name} reacted ${emoji} to your completion of "${taskOwner.task_title}"`,
          taskId
        )
      }
    }

    // Return updated counts
    const counts = db.prepare(`
      SELECT
        type,
        COUNT(*) as count
      FROM reactions
      WHERE task_id = ?
      GROUP BY type
    `).all(taskId) as any[]

    const userReactions = db.prepare(`
      SELECT type FROM reactions WHERE task_id = ? AND user_id = ?
    `).all(taskId, userId) as any[]

    const reactionCounts: Record<string, { count: number; userReacted: boolean }> = {
      fire: { count: 0, userReacted: false },
      clap: { count: 0, userReacted: false },
      star: { count: 0, userReacted: false },
    }

    counts.forEach(c => {
      if (reactionCounts[c.type]) {
        reactionCounts[c.type].count = c.count
      }
    })

    userReactions.forEach(r => {
      if (reactionCounts[r.type]) {
        reactionCounts[r.type].userReacted = true
      }
    })

    return NextResponse.json({ success: true, reactions: reactionCounts })
  } catch (error) {
    console.error('Error toggling reaction:', error)
    return NextResponse.json({ error: 'Failed to toggle reaction' }, { status: 500 })
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const taskId = parseInt(params.id)
    if (isNaN(taskId)) {
      return NextResponse.json({ error: 'Invalid task ID' }, { status: 400 })
    }

    const userId = 1 // TODO: Get from auth
    const db = database()

    const counts = db.prepare(`
      SELECT type, COUNT(*) as count
      FROM reactions WHERE task_id = ?
      GROUP BY type
    `).all(taskId) as any[]

    const userReactions = db.prepare(`
      SELECT type FROM reactions WHERE task_id = ? AND user_id = ?
    `).all(taskId, userId) as any[]

    const reactions: Record<string, { count: number; userReacted: boolean }> = {
      fire: { count: 0, userReacted: false },
      clap: { count: 0, userReacted: false },
      star: { count: 0, userReacted: false },
    }

    counts.forEach(c => {
      if (reactions[c.type]) reactions[c.type].count = c.count
    })
    userReactions.forEach(r => {
      if (reactions[r.type]) reactions[r.type].userReacted = true
    })

    return NextResponse.json({ reactions })
  } catch (error) {
    console.error('Error fetching reactions:', error)
    return NextResponse.json({ error: 'Failed to fetch reactions' }, { status: 500 })
  }
}
