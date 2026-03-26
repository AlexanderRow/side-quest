'use client'

import { useState, useEffect, useCallback } from 'react'
import { Trophy, Coins, Flame, Star, Store, Swords, Crown, Zap, Clock, Check, Lock, Loader2 } from 'lucide-react'
import { calculateLevel, getCurrentLevelProgress } from '@/lib/xp-system'
import Link from 'next/link'
import ChallengeCard from '@/components/ChallengeCard'

interface UserStats {
  id: number
  username: string
  total_xp: number
  level: number
  coins: number
  current_streak: number
  streak_shields: number
}

interface Badge {
  id: number
  name: string
  description: string
  icon: string
  requirement_type: string
  requirement_value: number
  xp_reward: number
  earned_at?: string
  progress?: number
  current_value?: number
  is_earned?: boolean
}

interface Challenge {
  id: number
  title: string
  description: string
  type: string
  target_type: string
  target_value: number
  reward_xp: number
  reward_coins: number
  start_date: string
  end_date: string
  user_progress: number
  user_completed: number
  user_claimed: number
}

interface LeaderboardUser {
  id: number
  username: string
  total_xp: number
  level: number
  current_streak: number
  rank: number
}

export default function RewardsPage() {
  const [user, setUser] = useState<UserStats | null>(null)
  const [badges, setBadges] = useState<{ earned: Badge[]; available: Badge[] }>({ earned: [], available: [] })
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [topUsers, setTopUsers] = useState<LeaderboardUser[]>([])
  const [loading, setLoading] = useState(true)

  const fetchAll = useCallback(async () => {
    try {
      const [statsRes, badgesRes, challengesRes, leaderboardRes] = await Promise.all([
        fetch('/api/user/stats'),
        fetch('/api/badges'),
        fetch('/api/challenges'),
        fetch('/api/leaderboard?period=weekly&limit=5'),
      ])

      const statsData = await statsRes.json()
      setUser(statsData.user)

      if (badgesRes.ok) {
        const badgesData = await badgesRes.json()
        // Process badges with progress
        const allBadges = badgesData.badges || badgesData
        if (Array.isArray(allBadges)) {
          const earned = allBadges.filter((b: any) => b.earned_at || b.is_earned)
          const available = allBadges.filter((b: any) => !b.earned_at && !b.is_earned)
          setBadges({ earned, available })
        }
      }

      if (challengesRes.ok) {
        const challengesData = await challengesRes.json()
        setChallenges(challengesData.challenges || [])
      }

      if (leaderboardRes.ok) {
        const leaderboardData = await leaderboardRes.json()
        setTopUsers(leaderboardData.users || [])
      }
    } catch (error) {
      console.error('Failed to load rewards data:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  const handleClaimChallenge = async (challengeId: number) => {
    const res = await fetch('/api/challenges/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challengeId }),
    })
    if (res.ok) {
      await fetchAll()
    }
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen p-4">
        <div className="space-y-6">
          <div className="h-8 w-64 bg-slate-700 rounded animate-pulse" />
          <div className="grid grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-24 bg-slate-700/50 rounded-xl animate-pulse" />
            ))}
          </div>
          <div className="h-24 bg-slate-700/50 rounded-xl animate-pulse" />
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 bg-slate-700/50 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  const level = calculateLevel(user.total_xp)
  const levelProgress = getCurrentLevelProgress(user.total_xp)
  const weeklyChallenges = challenges.filter(c => c.type === 'weekly')
  const monthlyChallenges = challenges.filter(c => c.type === 'monthly')

  return (
    <div className="min-h-screen p-4 pb-24">
      {/* Header Stats */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white mb-1">Rewards & Progress</h1>
        <p className="text-sm text-slate-400 mb-4">Track achievements, complete challenges, earn rewards</p>

        <div className="grid grid-cols-3 gap-3">
          <div className="glass-card text-center glow-gold">
            <Coins className="w-5 h-5 text-amber-400 mx-auto mb-1" />
            <div className="text-xl font-bold text-amber-400">{user.coins.toLocaleString()}</div>
            <div className="text-[10px] text-slate-400 uppercase tracking-wide">Coins</div>
          </div>
          <div className="glass-card text-center">
            <Flame className="w-5 h-5 text-orange-400 mx-auto mb-1" />
            <div className="text-xl font-bold text-orange-400">{user.current_streak}</div>
            <div className="text-[10px] text-slate-400 uppercase tracking-wide">Streak</div>
          </div>
          <div className="glass-card text-center">
            <Star className="w-5 h-5 text-indigo-400 mx-auto mb-1" />
            <div className="text-xl font-bold text-indigo-400">{level}</div>
            <div className="text-[10px] text-slate-400 uppercase tracking-wide">Level</div>
          </div>
        </div>

        {/* Level Progress */}
        <div className="glass-card mt-3">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-400">Level {level}</span>
            <span className="text-amber-400">{Math.round(levelProgress.progressPercentage)}%</span>
          </div>
          <div className="w-full bg-slate-700 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-amber-500 to-yellow-400 h-2 rounded-full transition-all duration-700"
              style={{ width: `${levelProgress.progressPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Challenges Section */}
      {challenges.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-white flex items-center space-x-2">
              <Swords className="w-5 h-5 text-emerald-400" />
              <span>Challenges</span>
            </h2>
          </div>

          {weeklyChallenges.length > 0 && (
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-blue-400 mb-2 flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5" />
                <span>Weekly</span>
              </h3>
              <div className="space-y-3">
                {weeklyChallenges.map(c => (
                  <ChallengeCard key={c.id} challenge={c} onClaim={handleClaimChallenge} />
                ))}
              </div>
            </div>
          )}

          {monthlyChallenges.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-purple-400 mb-2 flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5" />
                <span>Monthly</span>
              </h3>
              <div className="space-y-3">
                {monthlyChallenges.map(c => (
                  <ChallengeCard key={c.id} challenge={c} onClaim={handleClaimChallenge} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Badges Section */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white flex items-center space-x-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <span>Badges</span>
          </h2>
          <span className="text-xs text-slate-400">{badges.earned.length}/{badges.earned.length + badges.available.length}</span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {badges.earned.map(badge => (
            <div key={badge.id} className="glass-card text-center relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-amber-500/20 via-yellow-500/10 to-transparent" />
              <div className="relative z-10 py-3">
                <div className="text-3xl mb-2">{badge.icon || '🏆'}</div>
                <h3 className="font-semibold text-amber-400 text-xs">{badge.name}</h3>
                <div className="text-[10px] text-emerald-400 mt-1">Earned</div>
              </div>
            </div>
          ))}
          {badges.available.map(badge => (
            <div key={badge.id} className="glass-card text-center opacity-50">
              <div className="py-3">
                <div className="text-3xl mb-2 grayscale">{badge.icon || '🏆'}</div>
                <h3 className="font-semibold text-slate-400 text-xs">{badge.name}</h3>
                <div className="text-[10px] text-slate-500 mt-1">
                  <Lock className="w-3 h-3 inline" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Shop Preview */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white flex items-center space-x-2">
            <Store className="w-5 h-5 text-indigo-400" />
            <span>Coin Shop</span>
          </h2>
          <Link href="/shop" className="text-sm text-emerald-400 hover:text-emerald-300">
            Browse all
          </Link>
        </div>
        <Link href="/shop">
          <div className="glass-card hover:bg-white/10 transition-colors cursor-pointer">
            <div className="flex items-center space-x-4">
              <div className="text-4xl">🛍️</div>
              <div>
                <h3 className="font-semibold text-white text-sm">Spend your coins</h3>
                <p className="text-xs text-slate-400">Themes, avatars, power-ups & quest templates</p>
              </div>
              <div className="ml-auto flex items-center space-x-1">
                <Coins className="w-4 h-4 text-amber-400" />
                <span className="text-amber-400 font-bold text-sm">{user.coins}</span>
              </div>
            </div>
          </div>
        </Link>
      </div>

      {/* Leaderboard Preview */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white flex items-center space-x-2">
            <Crown className="w-5 h-5 text-amber-400" />
            <span>Leaderboard</span>
          </h2>
          <Link href="/leaderboard" className="text-sm text-emerald-400 hover:text-emerald-300">
            View all
          </Link>
        </div>
        <div className="glass-card p-2 space-y-1">
          {topUsers.slice(0, 5).map((u, i) => {
            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`
            return (
              <div key={u.id} className={`flex items-center space-x-3 p-2 rounded-lg ${u.id === 1 ? 'bg-indigo-500/10' : ''}`}>
                <span className="w-6 text-center text-sm">{medal}</span>
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-lime-500 flex items-center justify-center text-xs font-bold text-forest-900">
                  {u.username.charAt(0)}
                </div>
                <span className="flex-1 text-sm font-medium text-white truncate">{u.username}</span>
                <span className="text-xs text-amber-400 font-bold">{u.total_xp.toLocaleString()} XP</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
