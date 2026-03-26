import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'

// POST /api/feed/[id]/like - Toggle like on a feed post
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = database()
    const postId = parseInt(params.id)

    const post = db.prepare('SELECT * FROM feed_posts WHERE id = ?').get(postId) as any
    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }

    // Simple like increment (no per-user tracking for MVP)
    db.prepare('UPDATE feed_posts SET likes = likes + 1 WHERE id = ?').run(postId)

    const updated = db.prepare('SELECT likes FROM feed_posts WHERE id = ?').get(postId) as any

    return NextResponse.json({ likes: updated.likes })
  } catch (error) {
    console.error('Error liking post:', error)
    return NextResponse.json({ error: 'Failed to like' }, { status: 500 })
  }
}
