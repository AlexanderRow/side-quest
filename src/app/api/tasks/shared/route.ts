import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'

export async function GET(request: NextRequest) {
  try {
    const userId = 1 // TODO: Get from auth
    const { searchParams } = new URL(request.url)
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50)
    const before = searchParams.get('before') || null

    const db = database()
    const filter = searchParams.get('filter') || 'everyone'

    let query = `
      SELECT
        t.id as task_id,
        t.title as task_title,
        t.xp_reward,
        t.proof_url,
        t.completed_at,
        t.shared_to_feed,
        m.title as milestone_title,
        q.id as quest_id,
        q.title as quest_title,
        q.category,
        u.id as user_id,
        u.username,
        u.level as user_level,
        (SELECT COUNT(*) FROM reactions r WHERE r.task_id = t.id AND r.type = 'fire') as fire_count,
        (SELECT COUNT(*) FROM reactions r WHERE r.task_id = t.id AND r.type = 'clap') as clap_count,
        (SELECT COUNT(*) FROM reactions r WHERE r.task_id = t.id AND r.type = 'star') as star_count,
        (SELECT COUNT(*) FROM reactions r WHERE r.task_id = t.id AND r.type = 'fire' AND r.user_id = ?) as user_fire,
        (SELECT COUNT(*) FROM reactions r WHERE r.task_id = t.id AND r.type = 'clap' AND r.user_id = ?) as user_clap,
        (SELECT COUNT(*) FROM reactions r WHERE r.task_id = t.id AND r.type = 'star' AND r.user_id = ?) as user_star
      FROM tasks t
      JOIN milestones m ON t.milestone_id = m.id
      JOIN quests q ON m.quest_id = q.id
      JOIN users u ON q.user_id = u.id
      WHERE t.shared_to_feed = 1
        AND t.is_completed = 1
    `

    const params: any[] = [userId, userId, userId]

    // Friends-only filter
    if (filter === 'friends') {
      query += `
        AND (q.user_id = ? OR q.user_id IN (
          SELECT CASE
            WHEN f.requester_id = ? THEN f.addressee_id
            ELSE f.requester_id
          END
          FROM friendships f
          WHERE (f.requester_id = ? OR f.addressee_id = ?)
            AND f.status = 'accepted'
        ))
      `
      params.push(userId, userId, userId, userId)
    }

    if (before) {
      query += ` AND t.completed_at < ?`
      params.push(before)
    }

    query += ` ORDER BY t.completed_at DESC LIMIT ?`
    params.push(limit)

    const items = db.prepare(query).all(...params) as any[]

    const result = items.map(item => ({
      task_id: item.task_id,
      task_title: item.task_title,
      xp_reward: item.xp_reward,
      proof_url: item.proof_url,
      completed_at: item.completed_at,
      milestone_title: item.milestone_title,
      quest_id: item.quest_id,
      quest_title: item.quest_title,
      category: item.category,
      user: {
        id: item.user_id,
        username: item.username,
        level: item.user_level,
      },
      reactions: {
        fire: { count: item.fire_count, userReacted: item.user_fire > 0 },
        clap: { count: item.clap_count, userReacted: item.user_clap > 0 },
        star: { count: item.star_count, userReacted: item.user_star > 0 },
      },
    }))

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching shared tasks:', error)
    return NextResponse.json({ error: 'Failed to fetch shared tasks' }, { status: 500 })
  }
}
