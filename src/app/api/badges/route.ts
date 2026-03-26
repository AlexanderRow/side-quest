import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'
import { checkBadgeEligibility } from '@/lib/badge-system'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = 1 // TODO: Get from auth
    const includeProgress = searchParams.get('progress') === 'true'

    const db = database()
    
    // Get all badges with earned status
    const badges = db.prepare(`
      SELECT 
        b.*,
        ub.earned_at,
        ub.id as user_badge_id
      FROM badges b
      LEFT JOIN user_badges ub ON b.id = ub.badge_id AND ub.user_id = ?
      ORDER BY 
        CASE WHEN ub.earned_at IS NOT NULL THEN 0 ELSE 1 END,
        ub.earned_at DESC,
        b.requirement_value ASC
    `).all(userId) as any[]

    if (!includeProgress) {
      return NextResponse.json({
        badges,
        earned: badges.filter(b => b.earned_at),
        available: badges.filter(b => !b.earned_at)
      })
    }

    // Get user stats for progress calculation
    const userStats = db.prepare(`
      SELECT 
        u.*,
        COUNT(CASE WHEN q.status = 'completed' THEN 1 END) as quests_completed,
        COUNT(CASE WHEN t.is_completed = 1 THEN 1 END) as tasks_completed
      FROM users u
      LEFT JOIN quests q ON u.id = q.user_id
      LEFT JOIN milestones m ON q.id = m.quest_id
      LEFT JOIN tasks t ON m.id = t.milestone_id
      WHERE u.id = ?
      GROUP BY u.id
    `).get(userId) as any

    if (!userStats) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Calculate progress for each badge
    const badgesWithProgress = badges.map(badge => {
      let progress = 0
      let isEarned = !!badge.earned_at

      if (!isEarned) {
        switch (badge.requirement_type) {
          case 'level_reached':
            progress = Math.min((userStats.level / badge.requirement_value) * 100, 100)
            break
          case 'tasks_completed':
            progress = Math.min((userStats.tasks_completed / badge.requirement_value) * 100, 100)
            break
          case 'quests_completed':
            progress = Math.min((userStats.quests_completed / badge.requirement_value) * 100, 100)
            break
          case 'streak_days':
            progress = Math.min((userStats.current_streak / badge.requirement_value) * 100, 100)
            break
          case 'total_xp':
            progress = Math.min((userStats.total_xp / badge.requirement_value) * 100, 100)
            break
        }
      } else {
        progress = 100
      }

      return {
        ...badge,
        progress: Math.round(progress),
        is_earned: isEarned,
        current_value: getCurrentValue(badge.requirement_type, userStats)
      }
    })

    return NextResponse.json({
      badges: badgesWithProgress,
      earned: badgesWithProgress.filter(b => b.is_earned),
      available: badgesWithProgress.filter(b => !b.is_earned),
      user_stats: {
        level: userStats.level,
        total_xp: userStats.total_xp,
        tasks_completed: userStats.tasks_completed,
        quests_completed: userStats.quests_completed,
        current_streak: userStats.current_streak
      }
    })
  } catch (error) {
    console.error('Error fetching badges:', error)
    return NextResponse.json({ error: 'Failed to fetch badges' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = 1 // TODO: Get from auth
    const db = database()

    // Check for newly earned badges
    const newlyEarnedBadges = await checkBadgeEligibility(userId)

    if (newlyEarnedBadges.length === 0) {
      return NextResponse.json({ 
        success: true, 
        newBadges: [],
        message: 'No new badges earned'
      })
    }

    // Award the badges
    const insertUserBadge = db.prepare(`
      INSERT INTO user_badges (user_id, badge_id)
      VALUES (?, ?)
    `)

    const updateUserXp = db.prepare(`
      UPDATE users 
      SET total_xp = total_xp + ?, coins = coins + ?
      WHERE id = ?
    `)

    const transaction = db.transaction(() => {
      let totalXpReward = 0
      let totalCoins = 0

      newlyEarnedBadges.forEach(badge => {
        // Award the badge
        insertUserBadge.run(userId, badge.id)
        
        // Add XP and coin rewards
        totalXpReward += badge.xp_reward
        totalCoins += Math.floor(badge.xp_reward * 0.2) // 20% of XP as coins
      })

      // Update user stats
      if (totalXpReward > 0) {
        updateUserXp.run(totalXpReward, totalCoins, userId)
      }

      return { totalXpReward, totalCoins }
    })

    const rewards = transaction()

    return NextResponse.json({
      success: true,
      newBadges: newlyEarnedBadges,
      rewards: {
        xp_gained: rewards.totalXpReward,
        coins_gained: rewards.totalCoins
      },
      message: `Congratulations! You earned ${newlyEarnedBadges.length} new badge${newlyEarnedBadges.length > 1 ? 's' : ''}!`
    })
  } catch (error) {
    console.error('Error checking/awarding badges:', error)
    return NextResponse.json({ error: 'Failed to process badges' }, { status: 500 })
  }
}

function getCurrentValue(requirementType: string, userStats: any): number {
  switch (requirementType) {
    case 'level_reached':
      return userStats.level
    case 'tasks_completed':
      return userStats.tasks_completed
    case 'quests_completed':
      return userStats.quests_completed
    case 'streak_days':
      return userStats.current_streak
    case 'total_xp':
      return userStats.total_xp
    default:
      return 0
  }
}