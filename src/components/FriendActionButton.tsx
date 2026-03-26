'use client'

import { useState } from 'react'
import { UserPlus, UserCheck, Clock, UserMinus } from 'lucide-react'

interface FriendshipInfo {
  id: number
  status: string
  isSender: boolean
}

export default function FriendActionButton({
  targetUserId,
  friendship: initialFriendship,
}: {
  targetUserId: number
  friendship: FriendshipInfo | null
}) {
  const [friendship, setFriendship] = useState(initialFriendship)
  const [loading, setLoading] = useState(false)

  const handleSendRequest = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/friends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addressee_id: targetUserId }),
      })
      if (res.ok) {
        setFriendship({ id: 0, status: 'pending', isSender: true })
      }
    } catch (err) {
      console.error(err)
    }
    setLoading(false)
  }

  const handleAccept = async () => {
    if (!friendship) return
    setLoading(true)
    try {
      const res = await fetch(`/api/friends/${friendship.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'accept' }),
      })
      if (res.ok) {
        setFriendship({ ...friendship, status: 'accepted' })
      }
    } catch (err) {
      console.error(err)
    }
    setLoading(false)
  }

  const handleUnfriend = async () => {
    if (!friendship) return
    setLoading(true)
    try {
      const res = await fetch(`/api/friends/${friendship.id}`, { method: 'DELETE' })
      if (res.ok) {
        setFriendship(null)
      }
    } catch (err) {
      console.error(err)
    }
    setLoading(false)
  }

  if (!friendship || friendship.status === 'declined') {
    return (
      <button
        onClick={handleSendRequest}
        disabled={loading}
        className="w-full flex items-center justify-center space-x-2 py-2.5 bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-xl hover:bg-indigo-500/30 transition-colors disabled:opacity-50"
      >
        <UserPlus className="w-4 h-4" />
        <span className="text-sm font-medium">{loading ? 'Sending...' : 'Add Friend'}</span>
      </button>
    )
  }

  if (friendship.status === 'pending') {
    if (friendship.isSender) {
      return (
        <div className="w-full flex items-center justify-center space-x-2 py-2.5 bg-slate-700/50 text-slate-400 border border-slate-600/30 rounded-xl">
          <Clock className="w-4 h-4" />
          <span className="text-sm font-medium">Request Sent</span>
        </div>
      )
    }
    return (
      <button
        onClick={handleAccept}
        disabled={loading}
        className="w-full flex items-center justify-center space-x-2 py-2.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl hover:bg-emerald-500/30 transition-colors disabled:opacity-50"
      >
        <UserCheck className="w-4 h-4" />
        <span className="text-sm font-medium">{loading ? 'Accepting...' : 'Accept Request'}</span>
      </button>
    )
  }

  if (friendship.status === 'accepted') {
    return (
      <div className="flex space-x-2">
        <div className="flex-1 flex items-center justify-center space-x-2 py-2.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl">
          <UserCheck className="w-4 h-4" />
          <span className="text-sm font-medium">Friends</span>
        </div>
        <button
          onClick={handleUnfriend}
          disabled={loading}
          className="flex items-center justify-center px-3 py-2.5 bg-slate-700/50 text-slate-400 hover:text-red-400 hover:bg-red-500/10 border border-slate-600/30 rounded-xl transition-colors disabled:opacity-50"
        >
          <UserMinus className="w-4 h-4" />
        </button>
      </div>
    )
  }

  return null
}
