export interface XPCalculation {
  xpGained: number
  totalXp: number
  oldLevel: number
  newLevel: number
  leveledUp: boolean
  coinsGained: number
}

export interface BadgeEarned {
  id: number
  name: string
  description: string
  icon: string
  xpReward: number
}

export class XPSystem {
  private static readonly BASE_XP = 100
  private static readonly TASK_XP_MIN = 10
  private static readonly TASK_XP_MAX = 25
  private static readonly MILESTONE_XP_MIN = 50
  private static readonly MILESTONE_XP_MAX = 100
  private static readonly QUEST_XP_MIN = 200
  private static readonly QUEST_XP_MAX = 500
  private static readonly COINS_PER_TASK = 5
  private static readonly COINS_PER_LEVEL = 25

  /**
   * Calculate level from total XP
   * Formula: level = floor(sqrt(total_xp / 100))
   */
  static calculateLevel(totalXp: number): number {
    return Math.floor(Math.sqrt(totalXp / XPSystem.BASE_XP))
  }

  /**
   * Calculate XP required for a specific level
   */
  static getXpForLevel(level: number): number {
    return level * level * XPSystem.BASE_XP
  }

  /**
   * Calculate XP required for next level
   */
  static getXpForNextLevel(currentLevel: number): number {
    return XPSystem.getXpForLevel(currentLevel + 1)
  }

  /**
   * Calculate current progress within the current level
   */
  static getCurrentLevelProgress(totalXp: number): {
    currentLevelXp: number
    nextLevelXp: number
    progressXp: number
    progressPercentage: number
  } {
    const currentLevel = XPSystem.calculateLevel(totalXp)
    const currentLevelXp = XPSystem.getXpForLevel(currentLevel)
    const nextLevelXp = XPSystem.getXpForNextLevel(currentLevel)
    const progressXp = totalXp - currentLevelXp
    const neededXp = nextLevelXp - currentLevelXp
    const progressPercentage = neededXp > 0 ? Math.min((progressXp / neededXp) * 100, 100) : 100

    return {
      currentLevelXp,
      nextLevelXp,
      progressXp,
      progressPercentage
    }
  }

  /**
   * Calculate XP reward for task completion
   */
  static calculateTaskXp(taskTitle: string, difficulty: 'easy' | 'medium' | 'hard' = 'medium'): number {
    const baseXp = {
      easy: XPSystem.TASK_XP_MIN,
      medium: Math.floor((XPSystem.TASK_XP_MIN + XPSystem.TASK_XP_MAX) / 2),
      hard: XPSystem.TASK_XP_MAX
    }

    return baseXp[difficulty]
  }

  /**
   * Calculate XP reward for milestone completion
   */
  static calculateMilestoneXp(milestoneTitle: string, taskCount: number = 1): number {
    const baseXp = Math.floor((XPSystem.MILESTONE_XP_MIN + XPSystem.MILESTONE_XP_MAX) / 2)
    const bonusXp = Math.min(taskCount * 5, 25) // Bonus for more tasks, capped at 25
    return baseXp + bonusXp
  }

  /**
   * Calculate XP reward for quest completion
   */
  static calculateQuestXp(questTitle: string, milestoneCount: number = 1, category: string = 'general'): number {
    const baseXp = Math.floor((XPSystem.QUEST_XP_MIN + XPSystem.QUEST_XP_MAX) / 2)
    const milestoneBonus = Math.min(milestoneCount * 25, 100) // Bonus for more milestones
    
    // Category multipliers
    const categoryMultiplier = {
      health: 1.1,
      learning: 1.2,
      career: 1.15,
      creative: 1.05,
      social: 1.0
    }

    const multiplier = categoryMultiplier[category.toLowerCase() as keyof typeof categoryMultiplier] || 1.0
    
    return Math.floor((baseXp + milestoneBonus) * multiplier)
  }

  /**
   * Process XP gain and calculate level changes
   */
  static processXpGain(currentTotalXp: number, xpToAdd: number): XPCalculation {
    const oldLevel = XPSystem.calculateLevel(currentTotalXp)
    const newTotalXp = currentTotalXp + xpToAdd
    const newLevel = XPSystem.calculateLevel(newTotalXp)
    const leveledUp = newLevel > oldLevel
    
    // Calculate coins gained
    let coinsGained = Math.floor(xpToAdd / 10) // Base coins from XP
    if (leveledUp) {
      coinsGained += (newLevel - oldLevel) * XPSystem.COINS_PER_LEVEL // Bonus coins for leveling up
    }

    return {
      xpGained: xpToAdd,
      totalXp: newTotalXp,
      oldLevel,
      newLevel,
      leveledUp,
      coinsGained
    }
  }

  /**
   * Check if user earned any new badges
   */
  static checkBadgeEligibility(
    userId: number,
    stats: {
      level: number
      tasksCompleted: number
      questsCompleted: number
      currentStreak: number
      totalXp: number
    },
    allBadges: any[],
    earnedBadgeIds: number[]
  ): BadgeEarned[] {
    const newBadges: BadgeEarned[] = []

    for (const badge of allBadges) {
      // Skip if already earned
      if (earnedBadgeIds.includes(badge.id)) continue

      let eligible = false

      switch (badge.requirement_type) {
        case 'level_reached':
          eligible = stats.level >= badge.requirement_value
          break
        case 'tasks_completed':
          eligible = stats.tasksCompleted >= badge.requirement_value
          break
        case 'quests_completed':
          eligible = stats.questsCompleted >= badge.requirement_value
          break
        case 'streak_days':
          eligible = stats.currentStreak >= badge.requirement_value
          break
        case 'total_xp':
          eligible = stats.totalXp >= badge.requirement_value
          break
      }

      if (eligible) {
        newBadges.push({
          id: badge.id,
          name: badge.name,
          description: badge.description,
          icon: badge.icon,
          xpReward: badge.xp_reward || 0
        })
      }
    }

    return newBadges
  }

  /**
   * Calculate streak bonus XP
   */
  static calculateStreakBonus(streakDays: number): number {
    if (streakDays < 3) return 0
    if (streakDays < 7) return 5
    if (streakDays < 14) return 10
    if (streakDays < 30) return 20
    return 30 // Max streak bonus
  }

  /**
   * Get level title/name based on level
   */
  static getLevelTitle(level: number): string {
    if (level < 5) return 'Novice Adventurer'
    if (level < 10) return 'Aspiring Hero'
    if (level < 20) return 'Seasoned Quester'
    if (level < 35) return 'Elite Adventurer'
    if (level < 50) return 'Master Hero'
    if (level < 75) return 'Legendary Champion'
    return 'Mythic Legend'
  }

  /**
   * Get level color theme based on level
   */
  static getLevelColor(level: number): string {
    if (level < 10) return 'from-amber-500 to-yellow-400' // Gold
    if (level < 25) return 'from-emerald-500 to-green-400' // Green
    if (level < 50) return 'from-blue-500 to-cyan-400' // Blue
    if (level < 75) return 'from-purple-500 to-pink-400' // Purple
    return 'from-red-500 to-orange-400' // Red/Orange for max level
  }
}

// Utility functions for easy access
export const calculateLevel = XPSystem.calculateLevel
export const getXpForLevel = XPSystem.getXpForLevel
export const getXpForNextLevel = XPSystem.getXpForNextLevel
export const getCurrentLevelProgress = XPSystem.getCurrentLevelProgress
export const processXpGain = XPSystem.processXpGain
export const calculateTaskXp = XPSystem.calculateTaskXp
export const calculateMilestoneXp = XPSystem.calculateMilestoneXp
export const calculateQuestXp = XPSystem.calculateQuestXp
export const getLevelTitle = XPSystem.getLevelTitle
export const getLevelColor = XPSystem.getLevelColor