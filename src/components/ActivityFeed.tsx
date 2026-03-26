'use client'

import { useState, useEffect, useCallback } from 'react'
import { Flame, HandMetal, Star, RefreshCw, Image as ImageIcon, Video, Trophy } from 'lucide-react'
import ReactionBar from './ReactionBar'

interface Reaction {
  count: number
  userReacted: boolean
}

interface SharedTask {
  task_id: number
  task_title: string
  xp_reward: number
  proof_url: string | null
  completed_at: string
  milestone_title: string
  quest_id: number
  quest_title: string
  category: string
  user: {
    id: number
    username: string
    level: number
  }
  reactions: {
    fire: Reaction
    clap: Reaction
    star: Reaction
  }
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

const categoryColors: Record<string, string> = {
  Health: 'bg-red-500/20 border-red-500/30 text-red-300',
  Learning: 'bg-blue-500/20 border-blue-500/30 text-blue-300',
  Social: 'bg-green-500/20 border-green-500/30 text-green-300',
  Creative: 'bg-purple-500/20 border-purple-500/30 text-purple-300',
  Career: 'bg-yellow-500/20 border-yellow-500/30 text-yellow-300',
}

function ReactionButton({
  emoji,
  count,
  active,
  onClick,
}: {
  emoji: string
  count: number
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-sm transition-all duration-200 ${
        active
          ? 'bg-indigo-500/20 border border-indigo-500/40 text-indigo-300'
          : 'bg-slate-800/50 border border-slate-700/50 text-slate-400 hover:bg-slate-700/50 hover:text-slate-300'
      }`}
    >
      <span>{emoji}</span>
      {count > 0 && <span className="font-medium">{count}</span>}
    </button>
  )
}

function ActivityCard({
  item,
  onReact,
}: {
  item: SharedTask
  onReact: (taskId: number, type: string) => void
}) {
  const isVideo = item.proof_url?.match(/\.(mp4|webm|mov)$/i)

  return (
    <div className="glass-card space-y-3">
      {/* Header: user info + timestamp */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">
            {item.user.username.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-medium text-slate-100 text-sm">{item.user.username}</span>
              <span className="text-xs px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-medium">
                Lv.{item.user.level}
              </span>
            </div>
            <span className="text-xs text-slate-500">{timeAgo(item.completed_at)}</span>
          </div>
        </div>
      </div>

      {/* Quest + Task info */}
      <div>
        <div className="flex items-center space-x-2 mb-1">
          <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${categoryColors[item.category] || 'bg-slate-500/20 border-slate-500/30 text-slate-300'}`}>
            {item.category}
          </span>
          <span className="text-xs text-slate-500">{item.quest_title}</span>
        </div>
        <div className="flex items-center space-x-2">
          <Trophy className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span className="text-slate-200 font-medium">{item.task_title}</span>
        </div>
      </div>

      {/* Proof media */}
      {item.proof_url && (
        <div className="rounded-xl overflow-hidden border border-slate-700/50">
          {isVideo ? (
            <video
              src={item.proof_url}
              className="w-full max-h-64 object-cover"
              controls
              preload="metadata"
            />
          ) : (
            <img
              src={item.proof_url}
              alt="Proof"
              className="w-full max-h-64 object-cover"
              loading="lazy"
            />
          )}
        </div>
      )}

      {/* XP badge + Reactions */}
      <div className="flex items-center justify-between pt-1">
        <ReactionBar
          taskId={item.task_id}
          reactions={item.reactions}
          onReact={onReact}
        />
        <span className="text-xs font-semibold text-amber-400 bg-amber-500/10 px-2 py-1 rounded-full">
          +{item.xp_reward} XP
        </span>
      </div>
    </div>
  )
}

export default function ActivityFeed() {
  const [items, setItems] = useState<SharedTask[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [filter, setFilter] = useState<'everyone' | 'friends'>('everyone')

  const fetchItems = useCallback(async (before?: string) => {
    try {
      const params = new URLSearchParams({ limit: '20', filter })
      if (before) params.set('before', before)

      const res = await fetch(`/api/tasks/shared?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to fetch')
      const data: SharedTask[] = await res.json()
      return data
    } catch (err) {
      console.error('Error fetching activity feed:', err)
      return []
    }
  }, [])

  // Initial load + re-fetch on filter change
  useEffect(() => {
    setLoading(true)
    fetchItems().then(data => {
      setItems(data)
      setHasMore(data.length >= 20)
      setLoading(false)
    })
  }, [fetchItems, filter])

  const handleRefresh = async () => {
    setRefreshing(true)
    const data = await fetchItems()
    setItems(data)
    setHasMore(data.length >= 20)
    setRefreshing(false)
  }

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore || items.length === 0) return
    setLoadingMore(true)
    const lastItem = items[items.length - 1]
    const data = await fetchItems(lastItem.completed_at)
    setItems(prev => [...prev, ...data])
    setHasMore(data.length >= 20)
    setLoadingMore(false)
  }

  const handleReact = async (taskId: number, type: string) => {
    // Optimistic update
    setItems(prev =>
      prev.map(item => {
        if (item.task_id !== taskId) return item
        const reactionKey = type as keyof typeof item.reactions
        const current = item.reactions[reactionKey]
        return {
          ...item,
          reactions: {
            ...item.reactions,
            [type]: {
              count: current.userReacted ? current.count - 1 : current.count + 1,
              userReacted: !current.userReacted,
            },
          },
        }
      })
    )

    try {
      const res = await fetch(`/api/tasks/${taskId}/reactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      })

      if (res.ok) {
        const { reactions } = await res.json()
        // Update with server truth
        setItems(prev =>
          prev.map(item =>
            item.task_id === taskId ? { ...item, reactions } : item
          )
        )
      }
    } catch (err) {
      console.error('Error toggling reaction:', err)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="glass-card animate-pulse">
            <div className="flex items-center space-x-3 mb-3">
              <div className="w-9 h-9 rounded-full bg-slate-700" />
              <div className="space-y-1">
                <div className="h-3 w-24 bg-slate-700 rounded" />
                <div className="h-2 w-16 bg-slate-700/50 rounded" />
              </div>
            </div>
            <div className="h-4 w-3/4 bg-slate-700 rounded mb-2" />
            <div className="h-3 w-1/2 bg-slate-700/50 rounded" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Filter toggle */}
      <div className="flex items-center justify-between">
        <div className="flex space-x-1 bg-slate-800/50 rounded-lg p-1">
          {(['everyone', 'friends'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                filter === f
                  ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                  : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              {f === 'everyone' ? 'Everyone' : 'Friends Only'}
            </button>
          ))}
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center space-x-1.5 px-3 py-1.5 text-sm text-slate-400 hover:text-slate-300 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span className="text-xs">{refreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      {items.length > 0 ? (
        <>
          {items.map(item => (
            <ActivityCard
              key={`${item.task_id}-${item.completed_at}`}
              item={item}
              onReact={handleReact}
            />
          ))}

          {hasMore && (
            <div className="text-center pt-2 pb-4">
              <button
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="btn-secondary text-sm"
              >
                {loadingMore ? 'Loading...' : 'Load More'}
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="glass-card text-center py-12">
          <div className="w-16 h-16 bg-slate-700/50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Trophy className="w-8 h-8 text-slate-500" />
          </div>
          <h3 className="text-lg font-semibold text-slate-300 mb-2">No shared completions yet</h3>
          <p className="text-slate-400 text-sm">
            Be the first! Complete a task and toggle &quot;Share to Feed&quot; to show it here.
          </p>
        </div>
      )}
    </div>
  )
}
