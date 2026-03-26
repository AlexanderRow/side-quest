'use client'

import Link from 'next/link'
import { ReactNode } from 'react'
import { Sword, BookOpen, Heart, Palette, Briefcase, Target, Star, CheckCircle, Clock, Flame } from 'lucide-react'

interface Quest {
  id: number
  title: string
  description: string
  category: string
  status: 'not_started' | 'in_progress' | 'completed' | string
  total_xp_reward: number
  coin_reward: number
  created_at: string
  completed_at?: string
  progress_percentage?: number
  completed_tasks?: number
  total_tasks?: number
  difficulty?: string
}

interface QuestCardProps {
  quest: Quest
  showProgress?: boolean
  variant?: 'default' | 'compact' | 'home'
  className?: string
  onClick?: () => void
}

const categoryConfig: Record<string, { icon: typeof Sword; gradient: string; color: string }> = {
  Health: { icon: Heart, gradient: 'from-emerald-500 to-emerald-600', color: 'text-emerald-400' },
  Learning: { icon: BookOpen, gradient: 'from-blue-500 to-blue-600', color: 'text-blue-400' },
  Social: { icon: Target, gradient: 'from-purple-500 to-purple-600', color: 'text-purple-400' },
  Creative: { icon: Palette, gradient: 'from-pink-500 to-pink-600', color: 'text-pink-400' },
  Career: { icon: Briefcase, gradient: 'from-amber-500 to-amber-600', color: 'text-amber-400' },
}

function getDifficulty(xp: number): { label: string; glowClass: string; color: string; bgColor: string } {
  if (xp <= 300) return { label: 'Easy', glowClass: 'quest-glow-easy', color: 'text-quest-easy', bgColor: 'bg-quest-easy/15' }
  if (xp <= 450) return { label: 'Medium', glowClass: 'quest-glow-medium', color: 'text-quest-medium', bgColor: 'bg-quest-medium/15' }
  if (xp <= 600) return { label: 'Hard', glowClass: 'quest-glow-hard', color: 'text-quest-hard', bgColor: 'bg-quest-hard/15' }
  return { label: 'Epic', glowClass: 'quest-glow-epic', color: 'text-quest-epic', bgColor: 'bg-quest-epic/15' }
}

export default function QuestCard({
  quest,
  showProgress = true,
  variant = 'default',
  className = '',
  onClick
}: QuestCardProps) {
  const config = categoryConfig[quest.category] || { icon: Sword, gradient: 'from-slate-500 to-slate-600', color: 'text-slate-400' }
  const CategoryIcon = config.icon
  const questStatus = (quest.status === 'active' || quest.status === 'in_progress') ? 'in_progress' :
                      (quest.status === 'completed' ? 'completed' : 'not_started')
  const isCompleted = questStatus === 'completed'
  const isActive = questStatus === 'in_progress'
  const progress = quest.progress_percentage || 0
  const completedTasks = quest.completed_tasks || 0
  const totalTasks = quest.total_tasks || 0
  const difficulty = getDifficulty(quest.total_xp_reward)

  const glowClass = isCompleted ? 'quest-glow-completed' : difficulty.glowClass
  const activeGlow = isActive ? 'animate-glow-pulse' : ''

  const cardClasses = `
    block rounded-xl border transition-all duration-300 relative overflow-hidden
    bg-forest-800/60 backdrop-blur-sm
    hover:scale-[1.02] hover:-translate-y-0.5 hover:bg-forest-700/60
    active:scale-[0.98]
    ${glowClass}
    ${onClick ? 'cursor-pointer' : ''}
    ${variant === 'compact' ? 'p-3' : 'p-4'}
    ${className}
  `

  const renderContent = (): ReactNode => {
    if (variant === 'compact') return renderCompact()
    if (variant === 'home') return renderHome()
    return renderDefault()
  }

  const renderCompact = () => (
    <div className="flex items-center space-x-3">
      <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${config.gradient} flex items-center justify-center flex-shrink-0`}>
        <CategoryIcon className="w-4 h-4 text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-semibold text-white truncate text-sm">{quest.title}</h3>
          {isCompleted ? (
            <CheckCircle className="w-4 h-4 text-amber-400 flex-shrink-0 ml-2" />
          ) : (
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${difficulty.bgColor} ${difficulty.color}`}>
              {difficulty.label}
            </span>
          )}
        </div>
        {showProgress && !isCompleted && (
          <div className="w-full bg-forest-700 rounded-full h-1.5">
            <div
              className={`h-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all duration-500`}
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>
    </div>
  )

  const renderHome = () => (
    <div className="space-y-3">
      <div className="flex items-start justify-between">
        <div className="flex items-start space-x-3 flex-1 min-w-0">
          <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${config.gradient} flex items-center justify-center flex-shrink-0 mt-0.5`}>
            <CategoryIcon className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-white mb-1 truncate">{quest.title}</h3>
            <p className="text-slate-400 text-sm line-clamp-2">{quest.description}</p>
          </div>
        </div>
        <div className="ml-3 flex flex-col items-end space-y-1">
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${difficulty.bgColor} ${difficulty.color}`}>
            {difficulty.label}
          </span>
          <span className="xp-badge">+{quest.total_xp_reward} XP</span>
        </div>
      </div>

      {showProgress && !isCompleted && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">{completedTasks}/{totalTasks} milestones</span>
            <span className="text-emerald-400 font-medium">{Math.round(progress)}%</span>
          </div>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {isCompleted && (
        <div className="flex items-center justify-center py-2 bg-amber-500/10 rounded-lg border border-amber-500/20">
          <CheckCircle className="w-4 h-4 text-amber-400 mr-2" />
          <span className="text-amber-400 font-medium text-sm">Quest Completed!</span>
        </div>
      )}
    </div>
  )

  const renderDefault = () => (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-start space-x-3 flex-1 min-w-0">
          <div className={`w-11 h-11 rounded-lg bg-gradient-to-br ${config.gradient} flex items-center justify-center flex-shrink-0`}>
            <CategoryIcon className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-white mb-1">{quest.title}</h3>
            <p className="text-slate-400 text-sm line-clamp-2">{quest.description}</p>
          </div>
        </div>
      </div>

      {/* Meta row */}
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center space-x-2">
          <span className={`px-2 py-0.5 rounded text-xs font-bold ${difficulty.bgColor} ${difficulty.color}`}>
            {difficulty.label}
          </span>
          <span className={`px-2 py-0.5 rounded-full text-xs font-medium bg-gradient-to-r ${config.gradient} text-white`}>
            {quest.category}
          </span>
        </div>
        <div className="flex items-center space-x-3">
          <span className="xp-badge">
            <Star className="w-3 h-3 mr-1" />
            {quest.total_xp_reward} XP
          </span>
          <span className="text-slate-500 text-xs">
            {quest.coin_reward} coins
          </span>
        </div>
      </div>

      {/* Progress */}
      {showProgress && !isCompleted && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-sm text-slate-400">
            <span>{completedTasks}/{totalTasks} tasks completed</span>
            <span className="text-emerald-400 font-medium">{Math.round(progress)}%</span>
          </div>
          <div className="progress-bar h-2.5 rounded-full">
            <div
              className="progress-fill h-full"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Completed state */}
      {isCompleted && (
        <div className="flex items-center justify-center py-2.5 bg-gradient-to-r from-amber-500/10 to-yellow-500/10 rounded-lg border border-amber-500/20">
          <CheckCircle className="w-5 h-5 text-amber-400 mr-2" />
          <span className="text-amber-400 font-semibold">Quest Completed!</span>
          {quest.completed_at && (
            <span className="text-amber-400/60 text-xs ml-2">
              {new Date(quest.completed_at).toLocaleDateString()}
            </span>
          )}
        </div>
      )}
    </div>
  )

  if (onClick) {
    return (
      <div className={cardClasses} onClick={onClick}>
        {renderContent()}
      </div>
    )
  }

  return (
    <Link href={`/quests/${quest.id}`} className={cardClasses}>
      {renderContent()}
    </Link>
  )
}
