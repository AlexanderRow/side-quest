import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'

// GET /api/feed/activity - Get friend activity (quests started, completions, streaks, milestones, level ups)
export async function GET(request: NextRequest) {
  try {
    const db = database()
    const userId = 1 // TODO: Get from auth
    const searchParams = request.nextUrl.searchParams
    const page = parseInt(searchParams.get('page') || '1')
    const limit = 20
    const offset = (page - 1) * limit

    // Get friend IDs
    const friends = db.prepare(`
      SELECT CASE
        WHEN f.requester_id = ? THEN f.addressee_id
        ELSE f.requester_id
      END as friend_id
      FROM friendships f
      WHERE (f.requester_id = ? OR f.addressee_id = ?) AND f.status = 'accepted'
    `).all(userId, userId, userId) as any[]

    const friendIds = friends.map((f: any) => f.friend_id)

    if (friendIds.length === 0) {
      return NextResponse.json([])
    }

    const placeholders = friendIds.map(() => '?').join(',')

    // Union of different activity types from friends
    const activities = db.prepare(`
      SELECT * FROM (
        -- Quest completions shared to feed
        SELECT
          'quest_complete' as activity_type,
          fp.shared_at as activity_date,
          u.id as user_id,
          u.username,
          u.level as user_level,
          u.current_streak as user_streak,
          q.id as quest_id,
          q.title as quest_title,
          q.category as quest_category,
          q.total_xp_reward,
          fp.proof_text,
          fp.proof_image_path,
          NULL as milestone_title,
          NULL as streak_count,
          NULL as new_level
        FROM feed_posts fp
        JOIN users u ON fp.user_id = u.id
        JOIN quests q ON fp.quest_id = q.id
        WHERE fp.user_id IN (${placeholders})

        UNION ALL

        -- New quests started by friends (public only)
        SELECT
          'quest_started' as activity_type,
          q.created_at as activity_date,
          u.id as user_id,
          u.username,
          u.level as user_level,
          u.current_streak as user_streak,
          q.id as quest_id,
          q.title as quest_title,
          q.category as quest_category,
          q.total_xp_reward,
          NULL as proof_text,
          NULL as proof_image_path,
          NULL as milestone_title,
          NULL as streak_count,
          NULL as new_level
        FROM quests q
        JOIN users u ON q.user_id = u.id
        WHERE q.user_id IN (${placeholders}) AND q.visibility = 'public'

        UNION ALL

        -- Streak milestones from notifications (for friends)
        SELECT
          n.type as activity_type,
          n.created_at as activity_date,
          u.id as user_id,
          u.username,
          u.level as user_level,
          u.current_streak as user_streak,
          NULL as quest_id,
          NULL as quest_title,
          NULL as quest_category,
          NULL as total_xp_reward,
          NULL as proof_text,
          NULL as proof_image_path,
          NULL as milestone_title,
          NULL as streak_count,
          CASE WHEN n.type = 'level_up' THEN u.level ELSE NULL END as new_level
        FROM notifications n
        JOIN users u ON n.user_id = u.id
        WHERE n.user_id IN (${placeholders}) AND n.type IN ('level_up', 'streak_milestone')
      )
      ORDER BY activity_date DESC
      LIMIT ? OFFSET ?
    `).all(...friendIds, ...friendIds, ...friendIds, limit, offset) as any[]

    return NextResponse.json(activities)
  } catch (error) {
    console.error('Error fetching friend activity:', error)
    return NextResponse.json([], { status: 500 })
  }
}
