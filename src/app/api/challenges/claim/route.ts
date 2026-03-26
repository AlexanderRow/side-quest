import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'
import { calculateLevel } from '@/lib/xp-system'

export async function POST(request: NextRequest) {
  try {
    const { challengeId } = await request.json()
    const userId = 1
    const db = database()

    const uc = db.prepare(`
      SELECT uc.*, c.reward_xp, c.reward_coins, c.title
      FROM user_challenges uc
      JOIN challenges c ON uc.challenge_id = c.id
      WHERE uc.user_id = ? AND uc.challenge_id = ? AND uc.completed = 1 AND uc.claimed = 0
    `).get(userId, challengeId) as any

    if (!uc) {
      return NextResponse.json({ error: 'Challenge not claimable' }, { status: 400 })
    }

    const transaction = db.transaction(() => {
      // Mark as claimed
      db.prepare('UPDATE user_challenges SET claimed = 1 WHERE user_id = ? AND challenge_id = ?').run(userId, challengeId)

      // Award rewards
      const user = db.prepare('SELECT total_xp, level, coins FROM users WHERE id = ?').get(userId) as any
      const newXp = user.total_xp + uc.reward_xp
      const newLevel = calculateLevel(newXp)
      let levelBonus = 0
      if (newLevel > user.level) {
        levelBonus = (newLevel - user.level) * 25
      }

      db.prepare('UPDATE users SET total_xp = ?, level = ?, coins = coins + ? WHERE id = ?')
        .run(newXp, newLevel, uc.reward_coins + levelBonus, userId)

      return { xpGained: uc.reward_xp, coinsGained: uc.reward_coins + levelBonus, newLevel }
    })

    const result = transaction()
    return NextResponse.json({ success: true, ...result })
  } catch (error) {
    console.error('Error claiming challenge:', error)
    return NextResponse.json({ error: 'Failed to claim challenge' }, { status: 500 })
  }
}
