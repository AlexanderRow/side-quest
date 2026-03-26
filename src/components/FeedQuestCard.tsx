'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronUp, ChevronDown, Copy, Heart, BookOpen, Palette, Briefcase, Target, Sword, Star } from 'lucide-react'

interface FeedQuestCardProps {
  quest: {
    id: number
    title: string
    description: string
    category: string
    author_username: string
    author_level: number
    upvotes: number
    downvotes: number
    times_cloned: number
    totalTasks: number
    completedTasks: number
  }
  userVote?: 'up' | 'down' | null
  onVote?: (questId: number, voteType: 'up' | 'down' | 'none') => void
  onClone?: (questId: number) => void
}

const categoryConfig: Record<string, { icon: typeof Sword; color: string }> = {
  Health: { icon: Heart, color: 'text-emerald-400' },
  Learning: { icon: BookOpen, color: 'text-blue-400' },
  Social: { icon: Target, color: 'text-purple-400' },
  Creative: { icon: Palette, color: 'text-pink-400' },
  Career: { icon: Briefcase, color: 'text-amber-400' },
}

export default function FeedQuestCard({ quest, userVote, onVote, onClone }: FeedQuestCardProps) {
  const router = useRouter()
  const [isVoting, setIsVoting] = useState(false)
  const [isCloning, setIsCloning] = useState(false)
  const [currentVote, setCurrentVote] = useState(userVote)
  const [voteCount, setVoteCount] = useState(quest.upvotes - quest.downvotes)
  const [cloneCount, setCloneCount] = useState(quest.times_cloned)

  const config = categoryConfig[quest.category] || { icon: Sword, color: 'text-slate-400' }
  const CategoryIcon = config.icon

  const handleVote = async (e: React.MouseEvent, voteType: 'up' | 'down') => {
    e.preventDefault()
    e.stopPropagation()
    if (isVoting) return
    setIsVoting(true)

    try {
      const newVote = currentVote === voteType ? 'none' : voteType
      let newVoteCount = voteCount
      if (currentVote === 'up') newVoteCount -= 1
      if (currentVote === 'down') newVoteCount += 1
      if (newVote === 'up') newVoteCount += 1
      if (newVote === 'down') newVoteCount -= 1

      setCurrentVote(newVote === 'none' ? null : newVote)
      setVoteCount(newVoteCount)

      if (onVote) {
        onVote(quest.id, newVote)
      } else {
        const response = await fetch(`/api/quests/${quest.id}/vote`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ vote_type: newVote })
        })
        if (!response.ok) throw new Error('Failed to vote')
        const result = await response.json()
        setVoteCount(result.upvotes - result.downvotes)
        setCurrentVote(result.userVote)
      }
    } catch {
      setCurrentVote(userVote)
      setVoteCount(quest.upvotes - quest.downvotes)
    } finally {
      setIsVoting(false)
    }
  }

  const handleClone = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isCloning) return
    setIsCloning(true)

    try {
      setCloneCount(prev => prev + 1)
      if (onClone) {
        onClone(quest.id)
      } else {
        const response = await fetch(`/api/quests/${quest.id}/clone`, { method: 'POST' })
        if (!response.ok) throw new Error('Failed to clone')
        const clonedQuest = await response.json()
        setTimeout(() => router.push(`/quests/${clonedQuest.id}`), 1000)
      }
    } catch {
      setCloneCount(prev => prev - 1)
    } finally {
      setIsCloning(false)
    }
  }

  return (
    <Link href={`/quest/${quest.id}`}>
      <div className="rounded-xl border border-forest-600/50 bg-forest-800/60 backdrop-blur-sm p-4 hover:bg-forest-700/60 hover:border-emerald-500/20 transition-all duration-200 cursor-pointer">
        <div className="flex space-x-3">
          {/* Vote Column */}
          <div className="flex flex-col items-center space-y-0.5 min-w-[36px]">
            <button
              onClick={(e) => handleVote(e, 'up')}
              disabled={isVoting}
              className={`p-1 rounded-md transition-all duration-200 ${
                currentVote === 'up'
                  ? 'text-emerald-400 bg-emerald-500/20'
                  : 'text-slate-500 hover:text-emerald-400 hover:bg-emerald-500/10'
              } disabled:opacity-50`}
            >
              <ChevronUp className="w-5 h-5" />
            </button>
            <span className={`text-sm font-bold ${
              voteCount > 0 ? 'text-emerald-400' : voteCount < 0 ? 'text-red-400' : 'text-slate-500'
            }`}>
              {voteCount}
            </span>
            <button
              onClick={(e) => handleVote(e, 'down')}
              disabled={isVoting}
              className={`p-1 rounded-md transition-all duration-200 ${
                currentVote === 'down'
                  ? 'text-red-400 bg-red-500/20'
                  : 'text-slate-500 hover:text-red-400 hover:bg-red-500/10'
              } disabled:opacity-50`}
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-white mb-1.5 line-clamp-2 leading-snug">
                  {quest.title}
                </h3>
                <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-forest-700/80 ${config.color}`}>
                    <CategoryIcon className="w-3 h-3 mr-1" />
                    {quest.category}
                  </span>
                  <span className="text-xs text-slate-500">
                    by <span className="text-slate-300 font-medium">{quest.author_username}</span>
                    <span className="text-amber-400/70 ml-1">Lv.{quest.author_level}</span>
                  </span>
                </div>
              </div>
            </div>

            {quest.description && (
              <p className="text-slate-400 text-sm line-clamp-2 mb-3">
                {quest.description}
              </p>
            )}

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3 text-xs text-slate-500">
                <span className="flex items-center">
                  <Star className="w-3 h-3 mr-1 text-amber-400/70" />
                  {quest.completedTasks}/{quest.totalTasks} tasks
                </span>
                <span>{cloneCount} adventurers</span>
              </div>

              <button
                onClick={handleClone}
                disabled={isCloning}
                className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 transition disabled:opacity-50"
              >
                <Copy className="w-3 h-3 mr-1" />
                {isCloning ? 'Cloning...' : 'Clone'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}
