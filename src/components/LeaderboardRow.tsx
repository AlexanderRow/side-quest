'use client'

import { Flame } from 'lucide-react'

interface LeaderboardRowProps {
  user: {
    id: number
    username: string
    total_xp: number
    level: number
    current_streak: number
    rank: number
  }
  isCurrentUser: boolean
}

export default function LeaderboardRow({ user, isCurrentUser }: LeaderboardRowProps) {
  const getMedal = (rank: number) => {
    if (rank === 1) return '🥇'
    if (rank === 2) return '🥈'
    if (rank === 3) return '🥉'
    return `#${rank}`
  }

  const initial = user.username.charAt(0).toUpperCase()

  return (
    <div className={`flex items-center space-x-3 p-3 rounded-xl transition-colors ${
      isCurrentUser
        ? 'bg-indigo-500/15 border border-indigo-500/30'
        : 'hover:bg-white/5'
    }`}>
      {/* Rank */}
      <div className="w-8 text-center flex-shrink-0">
        {user.rank <= 3 ? (
          <span className="text-xl">{getMedal(user.rank)}</span>
        ) : (
          <span className="text-sm font-bold text-slate-500">{getMedal(user.rank)}</span>
        )}
      </div>

      {/* Avatar */}
      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
        user.rank === 1
          ? 'bg-gradient-to-br from-amber-400 to-yellow-500 text-forest-900'
          : user.rank === 2
            ? 'bg-gradient-to-br from-slate-300 to-slate-400 text-forest-900'
            : user.rank === 3
              ? 'bg-gradient-to-br from-orange-400 to-amber-500 text-forest-900'
              : 'bg-gradient-to-br from-emerald-500 to-lime-500 text-forest-900'
      }`}>
        {initial}
      </div>

      {/* Name and level */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center space-x-2">
          <span className={`font-semibold text-sm truncate ${isCurrentUser ? 'text-indigo-300' : 'text-white'}`}>
            {user.username}
          </span>
          {isCurrentUser && (
            <span className="text-[10px] px-1.5 py-0.5 bg-indigo-500/30 text-indigo-300 rounded-full">You</span>
          )}
        </div>
        <span className="text-xs text-slate-500">Level {user.level}</span>
      </div>

      {/* Stats */}
      <div className="text-right flex-shrink-0">
        <div className="text-sm font-bold text-amber-400">{user.total_xp.toLocaleString()} XP</div>
        {user.current_streak > 0 && (
          <div className="flex items-center justify-end space-x-1 text-xs text-orange-400">
            <Flame className="w-3 h-3" />
            <span>{user.current_streak}</span>
          </div>
        )}
      </div>
    </div>
  )
}
