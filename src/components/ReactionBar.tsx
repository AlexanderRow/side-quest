'use client'

import { useState, useRef, useEffect } from 'react'
import { X } from 'lucide-react'
import Link from 'next/link'

interface ReactionData {
  count: number
  userReacted: boolean
}

interface Reactor {
  user_id: number
  username: string
  level: number
  type: string
}

interface ReactionBarProps {
  taskId: number
  reactions: {
    fire: ReactionData
    clap: ReactionData
    star: ReactionData
  }
  onReact: (taskId: number, type: string) => void
}

const reactionConfig = [
  { type: 'fire', emoji: '🔥' },
  { type: 'clap', emoji: '👏' },
  { type: 'star', emoji: '⭐' },
]

export default function ReactionBar({ taskId, reactions, onReact }: ReactionBarProps) {
  const [showReactors, setShowReactors] = useState(false)
  const [reactors, setReactors] = useState<Reactor[]>([])
  const [loadingReactors, setLoadingReactors] = useState(false)
  const popupRef = useRef<HTMLDivElement>(null)

  const totalReactions = reactions.fire.count + reactions.clap.count + reactions.star.count

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popupRef.current && !popupRef.current.contains(event.target as Node)) {
        setShowReactors(false)
      }
    }
    if (showReactors) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showReactors])

  const fetchReactors = async () => {
    if (totalReactions === 0) return
    setLoadingReactors(true)
    setShowReactors(true)
    try {
      const res = await fetch(`/api/tasks/${taskId}/reactions/users`)
      if (res.ok) {
        const data = await res.json()
        setReactors(data.reactors)
      }
    } catch (err) {
      console.error('Error fetching reactors:', err)
    } finally {
      setLoadingReactors(false)
    }
  }

  return (
    <div className="relative">
      <div className="flex items-center space-x-2">
        {reactionConfig.map(({ type, emoji }) => {
          const data = reactions[type as keyof typeof reactions]
          return (
            <button
              key={type}
              onClick={() => onReact(taskId, type)}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-sm transition-all duration-200 ${
                data.userReacted
                  ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-800/50 border border-slate-700/50 text-slate-400 hover:bg-slate-700/50 hover:text-slate-300'
              }`}
            >
              <span>{emoji}</span>
              {data.count > 0 && <span className="font-medium">{data.count}</span>}
            </button>
          )
        })}

        {/* Total reaction count - clickable to show who reacted */}
        {totalReactions > 0 && (
          <button
            onClick={fetchReactors}
            className="text-xs text-slate-500 hover:text-slate-300 transition-colors ml-1"
          >
            {totalReactions} {totalReactions === 1 ? 'reaction' : 'reactions'}
          </button>
        )}
      </div>

      {/* Who Reacted Popup */}
      {showReactors && (
        <div
          ref={popupRef}
          className="absolute bottom-full left-0 mb-2 w-64 bg-forest-800 border border-forest-600/50 rounded-xl shadow-2xl z-50 overflow-hidden"
        >
          <div className="flex items-center justify-between p-3 border-b border-forest-700/50">
            <h4 className="text-xs font-semibold text-slate-200">Who Reacted</h4>
            <button
              onClick={() => setShowReactors(false)}
              className="text-slate-400 hover:text-slate-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="max-h-48 overflow-y-auto">
            {loadingReactors ? (
              <div className="p-4 text-center text-slate-500 text-xs">Loading...</div>
            ) : reactors.length === 0 ? (
              <div className="p-4 text-center text-slate-500 text-xs">No reactions yet</div>
            ) : (
              reactors.map((reactor, i) => {
                const emoji = reactor.type === 'fire' ? '🔥' : reactor.type === 'clap' ? '👏' : '⭐'
                return (
                  <Link
                    key={`${reactor.user_id}-${reactor.type}-${i}`}
                    href={`/profile/${reactor.user_id}`}
                    onClick={() => setShowReactors(false)}
                  >
                    <div className="flex items-center space-x-3 px-3 py-2 hover:bg-white/5 transition-colors">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {reactor.username.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-xs font-medium text-slate-200 truncate block">{reactor.username}</span>
                        <span className="text-[10px] text-slate-500">Lv.{reactor.level}</span>
                      </div>
                      <span className="text-sm">{emoji}</span>
                    </div>
                  </Link>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
