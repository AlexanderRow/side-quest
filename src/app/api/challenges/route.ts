import { NextResponse } from 'next/server'
import { database, generateWeeklyChallenges, generateMonthlyChallenges } from '@/lib/database'

export async function GET() {
  try {
    const userId = 1
    const db = database()

    // Auto-generate new challenges if needed
    generateWeeklyChallenges(db)
    generateMonthlyChallenges(db)

    const challenges = db.prepare(`
      SELECT
        c.*,
        COALESCE(uc.progress, 0) as user_progress,
        COALESCE(uc.completed, 0) as user_completed,
        COALESCE(uc.claimed, 0) as user_claimed,
        uc.completed_at as user_completed_at
      FROM challenges c
      LEFT JOIN user_challenges uc ON c.id = uc.challenge_id AND uc.user_id = ?
      WHERE c.active = 1 AND date('now') BETWEEN c.start_date AND c.end_date
      ORDER BY c.type, c.target_value
    `).all(userId)

    return NextResponse.json({ challenges })
  } catch (error) {
    console.error('Error fetching challenges:', error)
    return NextResponse.json({ error: 'Failed to fetch challenges' }, { status: 500 })
  }
}
