'use client'

import { useState } from 'react'
import { Coins, Zap, Clock, Check, Loader2, Trophy } from 'lucide-react'

interface ChallengeCardProps {
  challenge: {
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
  onClaim: (challengeId: number) => Promise<void>
}

export default function ChallengeCard({ challenge, onClaim }: ChallengeCardProps) {
  const [loading, setLoading] = useState(false)
  const progress = Math.min((challenge.user_progress / challenge.target_value) * 100, 100)
  const isCompleted = challenge.user_completed === 1
  const isClaimed = challenge.user_claimed === 1

  const endDate = new Date(challenge.end_date)
  const now = new Date()
  const daysLeft = Math.max(0, Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))

  const handleClaim = async () => {
    setLoading(true)
    try {
      await onClaim(challenge.id)
    } finally {
      setLoading(false)
    }
  }

  const typeBadge = challenge.type === 'weekly'
    ? 'bg-blue-500/20 text-blue-400 border-blue-500/30'
    : 'bg-purple-500/20 text-purple-400 border-purple-500/30'

  return (
    <div className={`glass-card ${isCompleted && !isClaimed ? 'quest-glow-completed' : ''} ${isClaimed ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <h3 className="font-semibold text-white text-sm">{challenge.title}</h3>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${typeBadge}`}>
              {challenge.type}
            </span>
          </div>
          <p className="text-xs text-slate-400">{challenge.description}</p>
        </div>
        {isClaimed && (
          <div className="flex-shrink-0 ml-2">
            <Trophy className="w-5 h-5 text-amber-400" />
          </div>
        )}
      </div>

      {/* Progress */}
      <div className="mb-3">
        <div className="flex justify-between text-xs mb-1">
          <span className="text-slate-400">
            {challenge.user_progress} / {challenge.target_value}
          </span>
          <span className="text-slate-500 flex items-center space-x-1">
            <Clock className="w-3 h-3" />
            <span>{daysLeft}d left</span>
          </span>
        </div>
        <div className="w-full bg-slate-700 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all duration-500 ${
              isCompleted
                ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                : 'bg-gradient-to-r from-emerald-500 to-lime-400'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Rewards and action */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3 text-xs">
          <span className="flex items-center space-x-1 text-indigo-400">
            <Zap className="w-3 h-3" />
            <span>{challenge.reward_xp} XP</span>
          </span>
          <span className="flex items-center space-x-1 text-amber-400">
            <Coins className="w-3 h-3" />
            <span>{challenge.reward_coins}</span>
          </span>
        </div>

        {isClaimed ? (
          <span className="text-xs text-emerald-400 flex items-center space-x-1">
            <Check className="w-3 h-3" />
            <span>Claimed</span>
          </span>
        ) : isCompleted ? (
          <button
            onClick={handleClaim}
            disabled={loading}
            className="px-4 py-1.5 rounded-lg text-xs font-medium bg-amber-500 hover:bg-amber-600 text-forest-900 transition-colors flex items-center space-x-1 active:scale-95"
          >
            {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trophy className="w-3 h-3" />}
            <span>Claim</span>
          </button>
        ) : (
          <span className="text-xs text-slate-500">{Math.round(progress)}%</span>
        )}
      </div>
    </div>
  )
}
