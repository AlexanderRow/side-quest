'use client'

import { useState, useEffect, useCallback } from 'react'
import { Trophy, Calendar, Users, Crown } from 'lucide-react'
import LeaderboardRow from '@/components/LeaderboardRow'

interface LeaderboardUser {
  id: number
  username: string
  total_xp: number
  level: number
  current_streak: number
  rank: number
}

const TABS = [
  { key: 'weekly', label: 'This Week', icon: Calendar },
  { key: 'alltime', label: 'All Time', icon: Crown },
  { key: 'friends', label: 'Friends', icon: Users },
]

export default function LeaderboardPage() {
  const [users, setUsers] = useState<LeaderboardUser[]>([])
  const [currentUserId, setCurrentUserId] = useState(1)
  const [activeTab, setActiveTab] = useState('weekly')
  const [loading, setLoading] = useState(true)

  const fetchLeaderboard = useCallback(async (period: string) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/leaderboard?period=${period}&limit=50`)
      const data = await res.json()
      setUsers(data.users || [])
      setCurrentUserId(data.currentUserId || 1)
    } catch (error) {
      console.error('Failed to load leaderboard:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchLeaderboard(activeTab) }, [activeTab, fetchLeaderboard])

  const currentUser = users.find(u => u.id === currentUserId)
  const isCurrentUserInView = users.slice(0, 10).some(u => u.id === currentUserId)

  return (
    <div className="min-h-screen p-4 pb-24">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center space-x-2 mb-1">
          <Trophy className="w-7 h-7 text-amber-400" />
          <span>Leaderboard</span>
        </h1>
        <p className="text-sm text-slate-400">See how you rank against other adventurers</p>
      </div>

      {/* Period Tabs */}
      <div className="flex space-x-2 mb-6">
        {TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 flex items-center justify-center space-x-1.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
              activeTab === tab.key
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
                : 'glass text-slate-400 hover:text-slate-200'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Top 3 Podium */}
      {!loading && users.length >= 3 && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          {/* 2nd place */}
          <div className="glass-card text-center pt-8">
            <div className="text-2xl mb-1">🥈</div>
            <div className="w-12 h-12 mx-auto rounded-full bg-gradient-to-br from-slate-300 to-slate-400 flex items-center justify-center text-forest-900 font-bold mb-2">
              {users[1].username.charAt(0)}
            </div>
            <div className="text-xs font-semibold text-white truncate px-1">{users[1].username}</div>
            <div className="text-xs text-amber-400 font-bold">{users[1].total_xp.toLocaleString()}</div>
          </div>

          {/* 1st place */}
          <div className="glass-card text-center quest-glow-completed -mt-2">
            <div className="text-3xl mb-1">🥇</div>
            <div className="w-14 h-14 mx-auto rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center text-forest-900 font-bold text-lg mb-2">
              {users[0].username.charAt(0)}
            </div>
            <div className="text-sm font-bold text-white truncate px-1">{users[0].username}</div>
            <div className="text-sm text-amber-400 font-bold">{users[0].total_xp.toLocaleString()}</div>
          </div>

          {/* 3rd place */}
          <div className="glass-card text-center pt-8">
            <div className="text-2xl mb-1">🥉</div>
            <div className="w-12 h-12 mx-auto rounded-full bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center text-forest-900 font-bold mb-2">
              {users[2].username.charAt(0)}
            </div>
            <div className="text-xs font-semibold text-white truncate px-1">{users[2].username}</div>
            <div className="text-xs text-amber-400 font-bold">{users[2].total_xp.toLocaleString()}</div>
          </div>
        </div>
      )}

      {/* Full list */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-16 bg-slate-700/30 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="glass-card p-2 space-y-1">
          {users.map(user => (
            <LeaderboardRow
              key={user.id}
              user={user}
              isCurrentUser={user.id === currentUserId}
            />
          ))}
        </div>
      )}

      {/* Sticky current user row if not visible */}
      {!loading && currentUser && !isCurrentUserInView && (
        <div className="fixed bottom-20 left-4 right-4 z-40 glass-card border border-indigo-500/30 p-1">
          <LeaderboardRow user={currentUser} isCurrentUser={true} />
        </div>
      )}

      {!loading && users.length === 0 && (
        <div className="text-center py-12">
          <Trophy className="w-12 h-12 mx-auto mb-3 text-slate-600" />
          <p className="text-slate-400">No leaderboard data yet</p>
        </div>
      )}
    </div>
  )
}
