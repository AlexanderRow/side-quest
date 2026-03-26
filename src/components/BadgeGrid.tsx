'use client'

import { useState, useEffect } from 'react'
import { 
  LockClosedIcon,
  StarIcon,
  TrophyIcon,
  HeartIcon,
  FireIcon,
  BoltIcon,
  ShieldCheckIcon,
  SparklesIcon
} from '@heroicons/react/24/outline'
import {
  StarIcon as StarIconSolid,
  TrophyIcon as TrophyIconSolid,
  HeartIcon as HeartIconSolid,
  FireIcon as FireIconSolid,
  BoltIcon as BoltIconSolid,
  ShieldCheckIcon as ShieldCheckIconSolid,
  SparklesIcon as SparklesIconSolid
} from '@heroicons/react/24/solid'

interface Badge {
  id: number
  name: string
  description: string
  icon: string
  requirement_type: string
  requirement_value: number
  earned_at?: string
}

interface BadgeGridProps {
  earned?: Badge[]
  available?: Badge[]
  badges?: Badge[]
  earnedBadges?: number[]
  userStats?: {
    total_xp: number
    level: number
    quests_completed: number
    current_streak: number
    total_tasks: number
  }
  variant?: 'default' | 'compact'
  className?: string
}

const iconMap = {
  star: { outline: StarIcon, solid: StarIconSolid },
  trophy: { outline: TrophyIcon, solid: TrophyIconSolid },
  heart: { outline: HeartIcon, solid: HeartIconSolid },
  fire: { outline: FireIcon, solid: FireIconSolid },
  bolt: { outline: BoltIcon, solid: BoltIconSolid },
  shield: { outline: ShieldCheckIcon, solid: ShieldCheckIconSolid },
  sparkles: { outline: SparklesIcon, solid: SparklesIconSolid }
}

const badgeColors = {
  bronze: 'from-amber-600 to-amber-700 border-amber-600/50 shadow-amber-500/20',
  silver: 'from-slate-400 to-slate-500 border-slate-400/50 shadow-slate-400/20',
  gold: 'from-yellow-400 to-yellow-500 border-yellow-400/50 shadow-yellow-400/30',
  diamond: 'from-blue-400 to-blue-500 border-blue-400/50 shadow-blue-400/30',
  legendary: 'from-purple-500 to-pink-500 border-purple-500/50 shadow-purple-500/30'
}

export default function BadgeGrid({
  earned = [],
  available = [],
  badges: badgesProp,
  earnedBadges = [],
  userStats,
  variant = 'default',
  className = ''
}: BadgeGridProps) {
  const [selectedBadge, setSelectedBadge] = useState<Badge | null>(null)

  // Support both the earned/available format and the badges/earnedBadges format
  const allBadges = badgesProp || [...earned, ...available]
  const earnedIds = earned.map(b => b.id).concat(earnedBadges)

  const getBadgeRarity = (badge: Badge): keyof typeof badgeColors => {
    if (badge.requirement_value >= 1000) return 'legendary'
    if (badge.requirement_value >= 500) return 'diamond'
    if (badge.requirement_value >= 100) return 'gold'
    if (badge.requirement_value >= 50) return 'silver'
    return 'bronze'
  }

  const isEarned = (badgeId: number) => earnedIds.includes(badgeId)

  const canEarn = (badge: Badge) => {
    if (!userStats) return false
    
    switch (badge.requirement_type) {
      case 'level':
        return userStats.level >= badge.requirement_value
      case 'xp':
        return userStats.total_xp >= badge.requirement_value
      case 'quests':
        return userStats.quests_completed >= badge.requirement_value
      case 'streak':
        return userStats.current_streak >= badge.requirement_value
      case 'tasks':
        return userStats.total_tasks >= badge.requirement_value
      default:
        return false
    }
  }

  const getIcon = (iconName: string, earned: boolean) => {
    const iconSet = iconMap[iconName as keyof typeof iconMap] || iconMap.star
    return earned ? iconSet.solid : iconSet.outline
  }

  const gridClasses = variant === 'compact' 
    ? 'grid grid-cols-4 sm:grid-cols-5 gap-3'
    : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4'

  return (
    <div className={`${className}`}>
      <div className={gridClasses}>
        {allBadges.map(badge => {
          const earned = isEarned(badge.id)
          const canBeEarned = canEarn(badge)
          const rarity = getBadgeRarity(badge)
          const Icon = getIcon(badge.icon, earned)
          const colorClasses = badgeColors[rarity]

          return (
            <div
              key={badge.id}
              className={`
                relative p-4 rounded-xl border glass-card transition-all duration-200
                ${variant === 'compact' ? 'p-3' : 'p-4'}
                ${earned 
                  ? `bg-gradient-to-br ${colorClasses} text-slate-900 glow-subtle hover:scale-105 cursor-pointer` 
                  : canBeEarned
                    ? 'border-slate-600 hover:border-slate-500 bg-slate-800/50 hover:bg-slate-700/50 cursor-pointer'
                    : 'border-slate-700 bg-slate-800/30 opacity-60'
                }
              `}
              onClick={() => setSelectedBadge(badge)}
            >
              {/* Badge content */}
              <div className="flex flex-col items-center space-y-2">
                <div className="relative">
                  <Icon className={`
                    ${variant === 'compact' ? 'w-6 h-6' : 'w-8 h-8'}
                    ${earned ? 'text-slate-900' : canBeEarned ? 'text-slate-300' : 'text-slate-500'}
                  `} />
                  
                  {!earned && !canBeEarned && (
                    <LockClosedIcon className="absolute -bottom-1 -right-1 w-3 h-3 text-slate-500 bg-slate-800 rounded-full p-0.5" />
                  )}
                </div>

                <div className="text-center">
                  <h3 className={`
                    font-semibold truncate
                    ${variant === 'compact' ? 'text-xs' : 'text-sm'}
                    ${earned ? 'text-slate-900' : 'text-slate-300'}
                  `}>
                    {badge.name}
                  </h3>
                  
                  {variant !== 'compact' && (
                    <p className={`
                      text-xs opacity-80 line-clamp-2 mt-1
                      ${earned ? 'text-slate-800' : 'text-slate-400'}
                    `}>
                      {badge.description}
                    </p>
                  )}
                </div>

                {/* Progress indicator for near completion */}
                {!earned && canBeEarned && (
                  <div className="absolute top-1 right-1">
                    <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                  </div>
                )}

                {/* Earned date */}
                {earned && badge.earned_at && variant !== 'compact' && (
                  <div className="text-xs text-slate-800 opacity-75">
                    {new Date(badge.earned_at).toLocaleDateString()}
                  </div>
                )}
              </div>

              {/* Shine effect for earned badges */}
              {earned && (
                <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shine pointer-events-none" />
              )}
            </div>
          )
        })}
      </div>

      {/* Empty state */}
      {allBadges.length === 0 && (
        <div className="text-center py-12">
          <TrophyIcon className="w-12 h-12 text-slate-500 mx-auto mb-3" />
          <p className="text-slate-400">No badges available yet</p>
        </div>
      )}

      {/* Badge detail modal */}
      {selectedBadge && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={() => setSelectedBadge(null)}
        >
          <div 
            className="bg-slate-800 rounded-xl border border-slate-700 p-6 max-w-sm w-full glass-card"
            onClick={e => e.stopPropagation()}
          >
            <div className="text-center space-y-4">
              <div className={`
                w-16 h-16 mx-auto rounded-full flex items-center justify-center
                ${isEarned(selectedBadge.id) 
                  ? `bg-gradient-to-br ${badgeColors[getBadgeRarity(selectedBadge)]}` 
                  : 'bg-slate-700'
                }
              `}>
                {(() => {
                  const Icon = getIcon(selectedBadge.icon, isEarned(selectedBadge.id))
                  return <Icon className={`w-8 h-8 ${isEarned(selectedBadge.id) ? 'text-slate-900' : 'text-slate-400'}`} />
                })()}
              </div>

              <div>
                <h2 className="text-xl font-bold text-white mb-2">{selectedBadge.name}</h2>
                <p className="text-slate-400 text-sm">{selectedBadge.description}</p>
              </div>

              <div className="bg-slate-700/50 rounded-lg p-3">
                <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Requirement</p>
                <p className="text-sm text-slate-300">
                  {selectedBadge.requirement_type === 'level' && `Reach level ${selectedBadge.requirement_value}`}
                  {selectedBadge.requirement_type === 'xp' && `Earn ${selectedBadge.requirement_value.toLocaleString()} XP`}
                  {selectedBadge.requirement_type === 'quests' && `Complete ${selectedBadge.requirement_value} quests`}
                  {selectedBadge.requirement_type === 'streak' && `Maintain a ${selectedBadge.requirement_value}-day streak`}
                  {selectedBadge.requirement_type === 'tasks' && `Complete ${selectedBadge.requirement_value} tasks`}
                </p>
              </div>

              {isEarned(selectedBadge.id) ? (
                <div className="text-emerald-400 text-sm font-medium">
                  ✨ Badge Earned!
                </div>
              ) : canEarn(selectedBadge) ? (
                <div className="text-amber-400 text-sm font-medium">
                  🎯 Ready to claim!
                </div>
              ) : (
                <div className="text-slate-500 text-sm">
                  🔒 Keep working toward this goal
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}