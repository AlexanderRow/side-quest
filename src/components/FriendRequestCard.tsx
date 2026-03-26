'use client'

import { useState } from 'react'
import { Check, X } from 'lucide-react'
import Link from 'next/link'

interface FriendRequest {
  friendship_id: number
  user_id: number
  username: string
  level: number
  total_xp: number
  current_streak: number
  created_at: string
}

export default function FriendRequestCard({
  request,
  onAction,
}: {
  request: FriendRequest
  onAction: (friendshipId: number, action: 'accept' | 'decline') => void
}) {
  const [acting, setActing] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  const handleAction = async (action: 'accept' | 'decline') => {
    setActing(true)
    await onAction(request.friendship_id, action)
    setDismissed(true)
  }

  if (dismissed) return null

  return (
    <div className={`glass-card flex items-center justify-between transition-all duration-300 ${dismissed ? 'opacity-0 -translate-x-full' : 'opacity-100'}`}>
      <Link href={`/profile/${request.user_id}`} className="flex items-center space-x-3 flex-1 min-w-0">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
          {request.username.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="flex items-center space-x-2">
            <span className="font-medium text-slate-100 text-sm truncate">{request.username}</span>
            <span className="text-xs px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-medium flex-shrink-0">
              Lv.{request.level}
            </span>
          </div>
          <span className="text-xs text-slate-500">Wants to be friends</span>
        </div>
      </Link>

      <div className="flex items-center space-x-2 flex-shrink-0 ml-3">
        <button
          onClick={() => handleAction('accept')}
          disabled={acting}
          className="p-2 rounded-full bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors disabled:opacity-50"
        >
          <Check className="w-5 h-5" />
        </button>
        <button
          onClick={() => handleAction('decline')}
          disabled={acting}
          className="p-2 rounded-full bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors disabled:opacity-50"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  )
}
