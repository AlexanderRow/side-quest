import { database } from '@/lib/database'

interface UserStats {
  level: number
  total_xp: number
  tasks_completed: number
  quests_completed: number
  current_streak: number
}

interface Badge {
  id: number
  name: string
  description: string
  icon: string
  requirement_type: string
  requirement_value: number
  xp_reward: number
}

export async function checkBadgeEligibility(userId: number): Promise<Badge[]> {
  try {
    const db = database()
    
    // Get user stats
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

    if (!userStats) return []

    // Get all badges
    const allBadges = db.prepare('SELECT * FROM badges').all() as Badge[]

    // Get already earned badges
    const earnedBadgeIds = db.prepare(`
      SELECT badge_id FROM user_badges WHERE user_id = ?
    `).all(userId) as any[]

    const earnedIds = earnedBadgeIds.map(row => row.badge_id)

    // Check eligibility for each badge
    const newlyEarnedBadges: Badge[] = []

    for (const badge of allBadges) {
      // Skip if already earned
      if (earnedIds.includes(badge.id)) continue

      let eligible = false

      switch (badge.requirement_type) {
        case 'level_reached':
          eligible = userStats.level >= badge.requirement_value
          break
        case 'tasks_completed':
          eligible = userStats.tasks_completed >= badge.requirement_value
          break
        case 'quests_completed':
          eligible = userStats.quests_completed >= badge.requirement_value
          break
        case 'streak_days':
          eligible = userStats.current_streak >= badge.requirement_value
          break
        case 'total_xp':
          eligible = userStats.total_xp >= badge.requirement_value
          break
      }

      if (eligible) {
        newlyEarnedBadges.push(badge)
      }
    }

    return newlyEarnedBadges
  } catch (error) {
    console.error('Error checking badge eligibility:', error)
    return []
  }
}

export async function awardBadge(userId: number, badgeId: number): Promise<boolean> {
  try {
    const db = database()
    
    // Check if badge is already earned
    const existingBadge = db.prepare(`
      SELECT id FROM user_badges WHERE user_id = ? AND badge_id = ?
    `).get(userId, badgeId)

    if (existingBadge) return false

    // Award the badge
    db.prepare(`
      INSERT INTO user_badges (user_id, badge_id)
      VALUES (?, ?)
    `).run(userId, badgeId)

    return true
  } catch (error) {
    console.error('Error awarding badge:', error)
    return false
  }
}