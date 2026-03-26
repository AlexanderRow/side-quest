'use client'

import { useState, useEffect } from 'react'
import { Bell, UserPlus, UserCheck, Flame, Trophy, Star, CheckCheck, Loader2 } from 'lucide-react'
import Link from 'next/link'

interface Notification {
  id: number
  type: string
  from_user_id: number | null
  from_username: string | null
  from_level: number | null
  reference_id: number | null
  message: string
  read: number
  created_at: string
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

const typeIcons: Record<string, typeof Bell> = {
  friend_request: UserPlus,
  friend_accepted: UserCheck,
  reaction: Flame,
  quest_complete: Trophy,
  level_up: Star,
  streak_milestone: Flame,
  task_reaction: Flame,
}

const typeColors: Record<string, string> = {
  friend_request: 'text-indigo-400 bg-indigo-500/20',
  friend_accepted: 'text-emerald-400 bg-emerald-500/20',
  reaction: 'text-orange-400 bg-orange-500/20',
  quest_complete: 'text-amber-400 bg-amber-500/20',
  level_up: 'text-purple-400 bg-purple-500/20',
  streak_milestone: 'text-orange-400 bg-orange-500/20',
  task_reaction: 'text-orange-400 bg-orange-500/20',
}

function getNotificationHref(notification: Notification): string {
  switch (notification.type) {
    case 'friend_request':
      return '/friends'
    case 'friend_accepted':
      return notification.from_user_id ? `/profile/${notification.from_user_id}` : '/friends'
    case 'reaction':
    case 'task_reaction':
      return '/activity'
    case 'quest_complete':
      return '/activity'
    case 'level_up':
      return '/profile'
    case 'streak_milestone':
      return '/profile'
    default:
      return '/'
  }
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  useEffect(() => {
    fetchNotifications()
  }, [])

  const fetchNotifications = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/notifications')
      if (res.ok) {
        const data = await res.json()
        setNotifications(data.notifications)
        setUnreadCount(data.unreadCount)
      }
    } catch (err) {
      console.error('Error fetching notifications:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await fetch('/api/notifications/read', { method: 'PATCH' })
      setNotifications(prev => prev.map(n => ({ ...n, read: 1 })))
      setUnreadCount(0)
    } catch (err) {
      console.error('Error marking notifications as read:', err)
    }
  }

  const handleMarkRead = async (notification: Notification) => {
    if (notification.read) return
    try {
      await fetch(`/api/notifications/${notification.id}/read`, { method: 'PATCH' })
      setNotifications(prev =>
        prev.map(n => n.id === notification.id ? { ...n, read: 1 } : n)
      )
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch (err) {
      console.error(err)
    }
  }

  const filteredNotifications = filter === 'unread'
    ? notifications.filter(n => !n.read)
    : notifications

  return (
    <div className="min-h-screen p-4 lg:p-8 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center">
            <Bell className="w-6 h-6 text-emerald-400 mr-2" />
            <span className="bg-gradient-to-r from-emerald-400 to-lime-400 bg-clip-text text-transparent">
              Notifications
            </span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-emerald-400 hover:bg-emerald-500/10 transition-colors"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex space-x-2 mb-6">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
            filter === 'all'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              : 'glass text-slate-400 hover:text-slate-300'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setFilter('unread')}
          className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
            filter === 'unread'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              : 'glass text-slate-400 hover:text-slate-300'
          }`}
        >
          Unread {unreadCount > 0 && `(${unreadCount})`}
        </button>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
        </div>
      ) : filteredNotifications.length === 0 ? (
        <div className="glass-card text-center py-12">
          <Bell className="w-12 h-12 text-emerald-400/20 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-300 mb-1">
            {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          </h3>
          <p className="text-sm text-slate-500">
            {filter === 'unread'
              ? 'You\'re all caught up!'
              : 'Complete quests and add friends to get started!'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredNotifications.map(notification => {
            const Icon = typeIcons[notification.type] || Bell
            const colorClass = typeColors[notification.type] || 'text-slate-400 bg-slate-500/20'
            const href = getNotificationHref(notification)

            return (
              <Link
                key={notification.id}
                href={href}
                onClick={() => handleMarkRead(notification)}
              >
                <div className={`flex items-start space-x-3 p-4 rounded-xl border transition-all duration-200 hover:border-emerald-500/20 ${
                  !notification.read
                    ? 'bg-emerald-500/5 border-emerald-500/10'
                    : 'border-forest-600/50 bg-forest-800/60'
                }`}>
                  <div className={`p-2 rounded-full flex-shrink-0 ${colorClass}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm leading-relaxed ${!notification.read ? 'text-slate-200' : 'text-slate-400'}`}>
                      {notification.message}
                    </p>
                    <span className="text-xs text-slate-500 mt-1 block">
                      {timeAgo(notification.created_at)}
                    </span>
                  </div>
                  {!notification.read && (
                    <div className="w-2.5 h-2.5 bg-emerald-400 rounded-full flex-shrink-0 mt-1.5" />
                  )}
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
