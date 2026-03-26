'use client'

import { useState } from 'react'
import { Heart, Trophy, Clock, Star, Sword, BookOpen, Palette, Briefcase, Target, UserCheck } from 'lucide-react'
import Link from 'next/link'

interface FeedPost {
  id: number
  quest_id: number
  user_id: number
  shared_at: string
  proof_text: string | null
  proof_image_path: string | null
  likes: number
  quest_title: string
  quest_description: string
  quest_category: string
  total_xp_reward: number
  quest_completed_at: string | null
  username: string
  user_level: number
  total_tasks: number
  completed_tasks: number
  is_friend?: number
}

const categoryConfig: Record<string, { icon: typeof Sword; color: string; gradient: string }> = {
  Health: { icon: Target, color: 'text-emerald-400', gradient: 'from-emerald-500 to-emerald-600' },
  Learning: { icon: BookOpen, color: 'text-blue-400', gradient: 'from-blue-500 to-blue-600' },
  Social: { icon: Target, color: 'text-purple-400', gradient: 'from-purple-500 to-purple-600' },
  Creative: { icon: Palette, color: 'text-pink-400', gradient: 'from-pink-500 to-pink-600' },
  Career: { icon: Briefcase, color: 'text-amber-400', gradient: 'from-amber-500 to-amber-600' },
}

function timeAgo(dateString: string): string {
  const now = new Date()
  const date = new Date(dateString)
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return date.toLocaleDateString()
}

function getCompletionTime(startDate: string, endDate: string | null): string {
  if (!endDate) return 'In progress'
  const start = new Date(startDate)
  const end = new Date(endDate)
  const days = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  if (days === 0) return 'Same day'
  if (days === 1) return '1 day'
  if (days < 7) return `${days} days`
  if (days < 30) return `${Math.floor(days / 7)} weeks`
  return `${Math.floor(days / 30)} months`
}

export default function FeedPostCard({ post }: { post: FeedPost }) {
  const [likes, setLikes] = useState(post.likes)
  const [liked, setLiked] = useState(false)
  const [isLiking, setIsLiking] = useState(false)

  const config = categoryConfig[post.quest_category] || { icon: Sword, color: 'text-slate-400', gradient: 'from-slate-500 to-slate-600' }
  const CategoryIcon = config.icon

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isLiking || liked) return
    setIsLiking(true)
    setLiked(true)
    setLikes(prev => prev + 1)

    try {
      await fetch(`/api/feed/${post.id}/like`, { method: 'POST' })
    } catch {
      setLiked(false)
      setLikes(prev => prev - 1)
    } finally {
      setIsLiking(false)
    }
  }

  return (
    <Link href={`/quest/${post.quest_id}`}>
      <div className="rounded-xl border border-forest-600/50 bg-forest-800/60 backdrop-blur-sm overflow-hidden hover:border-emerald-500/20 transition-all duration-200 cursor-pointer">
        {/* Header */}
        <div className="p-4 pb-3">
          <div className="flex items-center space-x-3 mb-3">
            <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${config.gradient} flex items-center justify-center`}>
              <span className="text-white text-sm font-bold">
                {post.username.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2">
                <span className="text-sm font-semibold text-white">{post.username}</span>
                <span className="text-xs text-amber-400/70">Lv.{post.user_level}</span>
                {post.is_friend ? (
                  <span className="flex items-center text-[10px] text-emerald-400/70">
                    <UserCheck className="w-2.5 h-2.5 mr-0.5" /> Friend
                  </span>
                ) : null}
              </div>
              <div className="flex items-center space-x-2 text-xs text-slate-500">
                <span>completed a quest</span>
                <span>·</span>
                <span>{timeAgo(post.shared_at)}</span>
              </div>
            </div>
            <Trophy className="w-5 h-5 text-amber-400" />
          </div>

          {/* Quest info */}
          <h3 className="font-bold text-white mb-1">{post.quest_title}</h3>
          {post.quest_description && (
            <p className="text-sm text-slate-400 line-clamp-2 mb-3">{post.quest_description}</p>
          )}

          {/* Proof text */}
          {post.proof_text && (
            <div className="glass rounded-lg p-3 mb-3">
              <p className="text-sm text-slate-300 italic">&ldquo;{post.proof_text}&rdquo;</p>
            </div>
          )}
        </div>

        {/* Proof image */}
        {post.proof_image_path && (
          <div className="px-4 pb-3">
            <img
              src={post.proof_image_path}
              alt="Quest proof"
              className="w-full rounded-lg object-cover max-h-64"
            />
          </div>
        )}

        {/* Stats bar */}
        <div className="px-4 py-3 border-t border-forest-700/50 flex items-center justify-between">
          <div className="flex items-center space-x-4 text-xs text-slate-500">
            <span className="flex items-center">
              <CategoryIcon className={`w-3 h-3 mr-1 ${config.color}`} />
              {post.quest_category}
            </span>
            <span className="flex items-center">
              <Star className="w-3 h-3 mr-1 text-amber-400" />
              +{post.total_xp_reward} XP
            </span>
            {post.quest_completed_at && (
              <span className="flex items-center">
                <Clock className="w-3 h-3 mr-1" />
                {getCompletionTime(post.shared_at, post.quest_completed_at)}
              </span>
            )}
          </div>

          {/* Like button */}
          <button
            onClick={handleLike}
            disabled={liked}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              liked
                ? 'bg-pink-500/20 text-pink-400 border border-pink-500/30'
                : 'bg-forest-700/50 text-slate-400 hover:text-pink-400 hover:bg-pink-500/10 border border-transparent'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
            <span>{likes}</span>
          </button>
        </div>
      </div>
    </Link>
  )
}
