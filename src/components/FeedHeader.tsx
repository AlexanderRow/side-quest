'use client'

import { Flame, Zap, Trophy, Sword } from 'lucide-react'
import LevelBadge from './LevelBadge'

interface FeedHeaderProps {
  user: {
    username: string
    level: number
    total_xp: number
    current_streak: number
  }
  activeQuests?: number
  completedQuests?: number
}

export default function FeedHeader({ user, activeQuests = 0, completedQuests = 0 }: FeedHeaderProps) {
  return (
    <div className="mb-6 space-y-4">
      {/* Greeting */}
      <div className="pt-2">
        <p className="text-slate-400 text-sm">Welcome back, adventurer</p>
        <h1 className="text-2xl font-bold text-white mt-1">
          {getGreeting()}, <span className="bg-gradient-to-r from-emerald-400 to-lime-400 bg-clip-text text-transparent">{user.username}</span>
        </h1>
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-4 gap-2">
        <div className="stat-card">
          <div className="flex items-center justify-center mb-1">
            <Sword className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-lg font-bold text-white">{activeQuests}</div>
          <div className="text-[10px] text-slate-500 uppercase tracking-wide">Active</div>
        </div>
        <div className="stat-card">
          <div className="flex items-center justify-center mb-1">
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-lg font-bold text-amber-400">{user.total_xp.toLocaleString()}</div>
          <div className="text-[10px] text-slate-500 uppercase tracking-wide">XP</div>
        </div>
        <div className="stat-card">
          <div className="flex items-center justify-center mb-1">
            <Flame className={`w-4 h-4 ${user.current_streak > 0 ? 'text-orange-400' : 'text-slate-600'}`} />
          </div>
          <div className="text-lg font-bold text-white">{user.current_streak}</div>
          <div className="text-[10px] text-slate-500 uppercase tracking-wide">Streak</div>
        </div>
        <div className="stat-card">
          <div className="flex items-center justify-center mb-1">
            <Trophy className="w-4 h-4 text-lime-400" />
          </div>
          <div className="text-lg font-bold text-white">{completedQuests}</div>
          <div className="text-[10px] text-slate-500 uppercase tracking-wide">Done</div>
        </div>
      </div>

      {/* Level Progress */}
      <div className="glass rounded-xl p-3 flex items-center space-x-3">
        <LevelBadge level={user.level} size="sm" />
        <div className="flex-1">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm font-medium text-slate-300">Level {user.level}</span>
            <span className="text-xs text-amber-400 font-medium">{user.total_xp.toLocaleString()} XP</span>
          </div>
          <div className="progress-bar h-1.5">
            <div className="progress-fill h-full" style={{ width: `${getXpProgress(user.total_xp)}%` }} />
          </div>
        </div>
      </div>
    </div>
  )
}

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function getXpProgress(totalXp: number): number {
  const level = Math.floor(Math.sqrt(totalXp / 100))
  const currentLevelXp = level * level * 100
  const nextLevelXp = (level + 1) * (level + 1) * 100
  const progress = ((totalXp - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100
  return Math.min(Math.max(progress, 0), 100)
}
