import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'

// GET /api/feed - Get feed posts
// Supports ?filter=friends to show only posts from friends
export async function GET(request: NextRequest) {
  try {
    const db = database()
    const searchParams = request.nextUrl.searchParams
    const page = parseInt(searchParams.get('page') || '1')
    const filter = searchParams.get('filter') || 'everyone'
    const userId = 1 // TODO: Get from auth
    const limit = 20
    const offset = (page - 1) * limit

    let whereClause = ''
    const params: any[] = []

    if (filter === 'friends') {
      whereClause = `AND fp.user_id IN (
        SELECT CASE
          WHEN f.requester_id = ? THEN f.addressee_id
          ELSE f.requester_id
        END
        FROM friendships f
        WHERE (f.requester_id = ? OR f.addressee_id = ?) AND f.status = 'accepted'
      )`
      params.push(userId, userId, userId)
    }

    const posts = db.prepare(`
      SELECT
        fp.*,
        q.title as quest_title,
        q.description as quest_description,
        q.category as quest_category,
        q.total_xp_reward,
        q.created_at as quest_created_at,
        q.completed_at as quest_completed_at,
        u.username,
        u.level as user_level,
        u.current_streak as user_streak,
        (SELECT COUNT(*) FROM tasks t
         JOIN milestones m ON t.milestone_id = m.id
         WHERE m.quest_id = q.id) as total_tasks,
        (SELECT COUNT(*) FROM tasks t
         JOIN milestones m ON t.milestone_id = m.id
         WHERE m.quest_id = q.id AND t.is_completed = 1) as completed_tasks,
        (SELECT COUNT(*) FROM friendships f2
         WHERE ((f2.requester_id = ? AND f2.addressee_id = fp.user_id) OR
                (f2.requester_id = fp.user_id AND f2.addressee_id = ?))
           AND f2.status = 'accepted') as is_friend
      FROM feed_posts fp
      JOIN quests q ON fp.quest_id = q.id
      JOIN users u ON fp.user_id = u.id
      WHERE 1=1 ${whereClause}
      ORDER BY fp.shared_at DESC
      LIMIT ? OFFSET ?
    `).all(userId, userId, ...params, limit, offset) as any[]

    return NextResponse.json(posts)
  } catch (error) {
    console.error('Error fetching feed:', error)
    return NextResponse.json([], { status: 500 })
  }
}

// POST /api/feed - Share a quest to the feed
export async function POST(request: NextRequest) {
  try {
    const db = database()
    const body = await request.json()
    const { quest_id, proof_text, proof_image_path } = body
    const user_id = 1 // TODO: Get from auth

    if (!quest_id) {
      return NextResponse.json({ error: 'quest_id is required' }, { status: 400 })
    }

    // Check if quest exists and belongs to user
    const quest = db.prepare('SELECT * FROM quests WHERE id = ? AND user_id = ?').get(quest_id, user_id) as any
    if (!quest) {
      return NextResponse.json({ error: 'Quest not found or not yours' }, { status: 404 })
    }

    // Check if already shared
    const existing = db.prepare('SELECT id FROM feed_posts WHERE quest_id = ? AND user_id = ?').get(quest_id, user_id) as any
    if (existing) {
      return NextResponse.json({ error: 'Quest already shared to feed' }, { status: 409 })
    }

    const result = db.prepare(`
      INSERT INTO feed_posts (quest_id, user_id, proof_text, proof_image_path)
      VALUES (?, ?, ?, ?)
    `).run(quest_id, user_id, proof_text || null, proof_image_path || null)

    const post = db.prepare('SELECT * FROM feed_posts WHERE id = ?').get(result.lastInsertRowid) as any

    return NextResponse.json(post, { status: 201 })
  } catch (error) {
    console.error('Error sharing to feed:', error)
    return NextResponse.json({ error: 'Failed to share' }, { status: 500 })
  }
}
