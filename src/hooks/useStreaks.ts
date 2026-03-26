'use client'

import { useState, useEffect, useCallback } from 'react'

interface StreakData {
  currentStreak: number
  longestStreak: number
  lastActiveDate: string | null
  streakShields: number
  isStreakActive: boolean
}

interface UseStreaksReturn {
  streakData: StreakData
  updateStreak: (completed?: boolean) => Promise<void>
  isLoading: boolean
  error: string | null
}

export function useStreaks(userId: number = 1): UseStreaksReturn {
  const [streakData, setStreakData] = useState<StreakData>({
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    streakShields: 0,
    isStreakActive: false
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Calculate if streak is still active
  const isStreakActive = useCallback((lastActiveDate: string | null): boolean => {
    if (!lastActiveDate) return false
    
    const lastActive = new Date(lastActiveDate)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    
    // Reset time to start of day for comparison
    const resetTime = (date: Date) => {
      date.setHours(0, 0, 0, 0)
      return date
    }
    
    resetTime(lastActive)
    resetTime(today)
    resetTime(yesterday)
    
    // Streak is active if last active was today or yesterday
    return lastActive.getTime() === today.getTime() || lastActive.getTime() === yesterday.getTime()
  }, [])

  // Calculate days between dates
  const daysBetween = useCallback((date1: Date, date2: Date): number => {
    const oneDay = 24 * 60 * 60 * 1000
    return Math.floor((date2.getTime() - date1.getTime()) / oneDay)
  }, [])

  // Fetch current streak data
  const fetchStreakData = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      const response = await fetch('/api/user/stats')
      if (!response.ok) {
        throw new Error('Failed to fetch streak data')
      }
      
      const data = await response.json()
      const user = data.user
      
      const streakActive = isStreakActive(user.last_active_date)
      
      setStreakData({
        currentStreak: user.current_streak || 0,
        longestStreak: Math.max(user.current_streak || 0, user.longest_streak || 0),
        lastActiveDate: user.last_active_date,
        streakShields: user.streak_shields || 0,
        isStreakActive: streakActive
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }, [isStreakActive])

  // Update streak when user completes tasks
  const updateStreak = useCallback(async (completed: boolean = true) => {
    if (!completed) return
    
    try {
      const today = new Date().toISOString().split('T')[0]
      const lastActiveDate = streakData.lastActiveDate?.split('T')[0]
      
      // Don't update if already updated today
      if (lastActiveDate === today) return
      
      let newStreak = streakData.currentStreak
      let streakShieldsUsed = 0
      
      if (streakData.lastActiveDate) {
        const lastActive = new Date(streakData.lastActiveDate)
        const todayDate = new Date()
        const daysSinceLastActive = daysBetween(lastActive, todayDate)
        
        if (daysSinceLastActive === 1) {
          // Consecutive day - increment streak
          newStreak += 1
        } else if (daysSinceLastActive === 2 && streakData.streakShields > 0) {
          // Missed one day but have shields - use shield
          newStreak += 1
          streakShieldsUsed = 1
        } else if (daysSinceLastActive > 1) {
          // Missed more than one day - reset streak
          newStreak = 1
        }
      } else {
        // First day
        newStreak = 1
      }
      
      // Award streak shields at certain milestones
      let newStreakShields = Math.max(0, streakData.streakShields - streakShieldsUsed)
      if (newStreak > 0 && newStreak % 7 === 0) {
        newStreakShields += 1 // Award shield every 7 days
      }
      
      // Update user stats
      const response = await fetch('/api/user/stats', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_streak: newStreak,
          streak_shields: newStreakShields,
          last_active_date: new Date().toISOString()
        })
      })
      
      if (!response.ok) {
        throw new Error('Failed to update streak')
      }
      
      // Update local state
      setStreakData(prev => ({
        ...prev,
        currentStreak: newStreak,
        longestStreak: Math.max(newStreak, prev.longestStreak),
        lastActiveDate: new Date().toISOString(),
        streakShields: newStreakShields,
        isStreakActive: true
      }))
      
      // Show achievement notification for milestones
      if (newStreak > 1 && (newStreak % 7 === 0 || newStreak % 30 === 0)) {
        showStreakAchievement(newStreak)
      }
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update streak')
    }
  }, [streakData, daysBetween])

  // Show streak achievement notification
  const showStreakAchievement = (streak: number) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      const milestone = streak % 30 === 0 ? `${streak} Day` : `${streak} Day`
      new Notification('🔥 Streak Achievement!', {
        body: `Amazing! You've maintained a ${milestone} streak!`,
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-192x192.png'
      })
    }
    
    // Also dispatch custom event for in-app notifications
    window.dispatchEvent(new CustomEvent('streakAchievement', {
      detail: { streak, milestone: streak % 30 === 0 ? 'monthly' : 'weekly' }
    }))
  }

  // Check and update streak on mount and when focus returns
  useEffect(() => {
    fetchStreakData()
    
    // Check streak when page becomes visible
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchStreakData()
      }
    }
    
    document.addEventListener('visibilitychange', handleVisibilityChange)
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [fetchStreakData])

  // Auto-check streak status periodically
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date()
      const hour = now.getHours()
      
      // Check at midnight and noon
      if ((hour === 0 || hour === 12) && now.getMinutes() === 0) {
        fetchStreakData()
      }
    }, 60000) // Check every minute
    
    return () => clearInterval(interval)
  }, [fetchStreakData])

  return {
    streakData,
    updateStreak,
    isLoading,
    error
  }
}

// Utility hook for streak calculations
export function useStreakCalculations() {
  const getStreakColor = useCallback((streak: number): string => {
    if (streak === 0) return 'text-slate-500'
    if (streak < 3) return 'text-orange-400'
    if (streak < 7) return 'text-orange-500'
    if (streak < 14) return 'text-red-500'
    if (streak < 30) return 'text-red-600'
    return 'text-purple-500' // Epic streak
  }, [])

  const getStreakTitle = useCallback((streak: number): string => {
    if (streak === 0) return 'No Streak'
    if (streak === 1) return 'Getting Started'
    if (streak < 7) return 'Building Momentum'
    if (streak < 14) return 'On Fire'
    if (streak < 30) return 'Unstoppable'
    if (streak < 100) return 'Legendary'
    return 'Mythic'
  }, [])

  const getNextMilestone = useCallback((streak: number): { days: number; title: string } => {
    const milestones = [
      { days: 1, title: 'First Day' },
      { days: 3, title: 'Building Habit' },
      { days: 7, title: 'One Week' },
      { days: 14, title: 'Two Weeks' },
      { days: 30, title: 'One Month' },
      { days: 60, title: 'Two Months' },
      { days: 100, title: 'Century Club' },
      { days: 365, title: 'Year Long' }
    ]
    
    const nextMilestone = milestones.find(m => m.days > streak)
    return nextMilestone || { days: streak + 100, title: 'Keep Going!' }
  }, [])

  return {
    getStreakColor,
    getStreakTitle,
    getNextMilestone
  }
}