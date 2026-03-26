'use client'

import { useState, useEffect, useCallback } from 'react'
import { Users, UserPlus, Search, Flame, UserCheck, Clock } from 'lucide-react'
import FriendRequestCard from '@/components/FriendRequestCard'
import Link from 'next/link'

type Tab = 'friends' | 'requests' | 'find'

interface Friend {
  id: number
  username: string
  level: number
  current_streak: number
  total_xp: number
  last_active_date: string | null
  friendship_id: number
  friends_since: string
}

interface FriendRequest {
  friendship_id: number
  user_id: number
  username: string
  level: number
  total_xp: number
  current_streak: number
  created_at: string
}

interface SearchResult {
  id: number
  username: string
  level: number
  total_xp: number
  current_streak: number
  friendship_status: string | null
  friendship_id: number | null
  requester_id: number | null
}

export default function FriendsPage() {
  const [activeTab, setActiveTab] = useState<Tab>('friends')
  const [friends, setFriends] = useState<Friend[]>([])
  const [requests, setRequests] = useState<FriendRequest[]>([])
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)
  const [sendingRequest, setSendingRequest] = useState<number | null>(null)

  const fetchFriends = useCallback(async () => {
    try {
      const res = await fetch('/api/friends')
      if (res.ok) setFriends(await res.json())
    } catch (err) {
      console.error('Error fetching friends:', err)
    }
  }, [])

  const fetchRequests = useCallback(async () => {
    try {
      const res = await fetch('/api/friends/requests')
      if (res.ok) setRequests(await res.json())
    } catch (err) {
      console.error('Error fetching requests:', err)
    }
  }, [])

  useEffect(() => {
    Promise.all([fetchFriends(), fetchRequests()]).then(() => setLoading(false))
  }, [fetchFriends, fetchRequests])

  const handleSearch = async (query: string) => {
    setSearchQuery(query)
    if (query.length < 1) {
      setSearchResults([])
      return
    }
    setSearching(true)
    try {
      const res = await fetch(`/api/users/search?q=${encodeURIComponent(query)}`)
      if (res.ok) setSearchResults(await res.json())
    } catch (err) {
      console.error('Error searching users:', err)
    }
    setSearching(false)
  }

  const handleRequestAction = async (friendshipId: number, action: 'accept' | 'decline') => {
    try {
      const res = await fetch(`/api/friends/${friendshipId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
      if (res.ok) {
        setRequests(prev => prev.filter(r => r.friendship_id !== friendshipId))
        if (action === 'accept') fetchFriends()
      }
    } catch (err) {
      console.error('Error handling request:', err)
    }
  }

  const handleSendRequest = async (addresseeId: number) => {
    setSendingRequest(addresseeId)
    try {
      const res = await fetch('/api/friends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addressee_id: addresseeId }),
      })
      if (res.ok) {
        setSearchResults(prev =>
          prev.map(u =>
            u.id === addresseeId ? { ...u, friendship_status: 'pending', requester_id: 1 } : u
          )
        )
      }
    } catch (err) {
      console.error('Error sending friend request:', err)
    }
    setSendingRequest(null)
  }

  const handleUnfriend = async (friendshipId: number) => {
    try {
      const res = await fetch(`/api/friends/${friendshipId}`, { method: 'DELETE' })
      if (res.ok) {
        setFriends(prev => prev.filter(f => f.friendship_id !== friendshipId))
      }
    } catch (err) {
      console.error('Error removing friend:', err)
    }
  }

  const tabs: { key: Tab; label: string; icon: typeof Users; count?: number }[] = [
    { key: 'friends', label: 'Friends', icon: Users, count: friends.length },
    { key: 'requests', label: 'Requests', icon: UserPlus, count: requests.length },
    { key: 'find', label: 'Find', icon: Search },
  ]

  return (
    <div className="min-h-screen p-4 pt-8 pb-24">
      <div className="text-center mb-6 pt-2">
        <h1 className="text-2xl font-bold tracking-tight">
          <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-amber-400 bg-clip-text text-transparent">
            Friends
          </span>
        </h1>
        <p className="text-sm text-slate-400 mt-1">Connect with fellow adventurers</p>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-slate-800/50 rounded-xl p-1 mb-6">
        {tabs.map(tab => {
          const Icon = tab.icon
          const isActive = activeTab === tab.key
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 flex items-center justify-center space-x-1.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                  : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                  isActive ? 'bg-indigo-500/30 text-indigo-300' : 'bg-slate-700 text-slate-400'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="glass-card animate-pulse">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-slate-700" />
                <div className="space-y-1 flex-1">
                  <div className="h-3 w-24 bg-slate-700 rounded" />
                  <div className="h-2 w-16 bg-slate-700/50 rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Friends Tab */}
          {activeTab === 'friends' && (
            <div className="space-y-3">
              {friends.length === 0 ? (
                <div className="glass-card text-center py-12">
                  <Users className="w-12 h-12 text-slate-500 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-slate-300 mb-2">No friends yet</h3>
                  <p className="text-slate-400 text-sm mb-4">Find adventurers to team up with!</p>
                  <button
                    onClick={() => setActiveTab('find')}
                    className="btn-primary text-sm"
                  >
                    Find Friends
                  </button>
                </div>
              ) : (
                friends.map(friend => (
                  <Link key={friend.id} href={`/profile/${friend.id}`}>
                    <div className="glass-card flex items-center justify-between hover:bg-slate-800/60 transition-colors cursor-pointer">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">
                          {friend.username.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-medium text-slate-100 text-sm">{friend.username}</span>
                            <span className="text-xs px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-medium">
                              Lv.{friend.level}
                            </span>
                          </div>
                          <div className="flex items-center space-x-3 mt-0.5">
                            {friend.current_streak > 0 && (
                              <span className="flex items-center space-x-1 text-xs text-orange-400">
                                <Flame className="w-3 h-3" />
                                <span>{friend.current_streak}d streak</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          handleUnfriend(friend.friendship_id)
                        }}
                        className="text-xs text-slate-500 hover:text-red-400 transition-colors px-2 py-1"
                      >
                        Unfriend
                      </button>
                    </div>
                  </Link>
                ))
              )}
            </div>
          )}

          {/* Requests Tab */}
          {activeTab === 'requests' && (
            <div className="space-y-3">
              {requests.length === 0 ? (
                <div className="glass-card text-center py-12">
                  <UserPlus className="w-12 h-12 text-slate-500 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-slate-300 mb-2">No pending requests</h3>
                  <p className="text-slate-400 text-sm">Friend requests you receive will appear here.</p>
                </div>
              ) : (
                requests.map(req => (
                  <FriendRequestCard
                    key={req.friendship_id}
                    request={req}
                    onAction={handleRequestAction}
                  />
                ))
              )}
            </div>
          )}

          {/* Find Tab */}
          {activeTab === 'find' && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search by username..."
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-slate-100 text-sm placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50"
                />
              </div>

              {searching ? (
                <div className="text-center py-8 text-slate-400 text-sm">Searching...</div>
              ) : searchResults.length > 0 ? (
                <div className="space-y-3">
                  {searchResults.map(user => (
                    <div key={user.id} className="glass-card flex items-center justify-between">
                      <Link href={`/profile/${user.id}`} className="flex items-center space-x-3 flex-1 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                          {user.username.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center space-x-2">
                            <span className="font-medium text-slate-100 text-sm truncate">{user.username}</span>
                            <span className="text-xs px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-medium flex-shrink-0">
                              Lv.{user.level}
                            </span>
                          </div>
                          {user.current_streak > 0 && (
                            <span className="flex items-center space-x-1 text-xs text-orange-400 mt-0.5">
                              <Flame className="w-3 h-3" />
                              <span>{user.current_streak}d streak</span>
                            </span>
                          )}
                        </div>
                      </Link>
                      <div className="flex-shrink-0 ml-3">
                        {user.friendship_status === 'accepted' ? (
                          <span className="flex items-center space-x-1 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full">
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Friends</span>
                          </span>
                        ) : user.friendship_status === 'pending' ? (
                          <span className="flex items-center space-x-1 text-xs text-slate-400 bg-slate-700/50 px-3 py-1.5 rounded-full">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Pending</span>
                          </span>
                        ) : (
                          <button
                            onClick={() => handleSendRequest(user.id)}
                            disabled={sendingRequest === user.id}
                            className="flex items-center space-x-1 text-xs text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 px-3 py-1.5 rounded-full transition-colors disabled:opacity-50"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>{sendingRequest === user.id ? 'Sending...' : 'Add Friend'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : searchQuery.length > 0 ? (
                <div className="text-center py-8 text-slate-400 text-sm">No users found</div>
              ) : (
                <div className="text-center py-8 text-slate-400 text-sm">
                  Search for users by their username
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
