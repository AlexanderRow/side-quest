'use client'

import { useState, useEffect, useRef } from 'react'
import { Bell, UserPlus, UserCheck, Flame, Trophy, Star } from 'lucide-react'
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
}

const typeColors: Record<string, string> = {
  friend_request: 'text-indigo-400 bg-indigo-500/20',
  friend_accepted: 'text-emerald-400 bg-emerald-500/20',
  reaction: 'text-orange-400 bg-orange-500/20',
  quest_complete: 'text-amber-400 bg-amber-500/20',
  level_up: 'text-purple-400 bg-purple-500/20',
}

function getNotificationHref(notification: Notification): string {
  switch (notification.type) {
    case 'friend_request':
      return '/friends'
    case 'friend_accepted':
      return notification.from_user_id ? `/profile/${notification.from_user_id}` : '/friends'
    case 'reaction':
      return '/activity'
    case 'quest_complete':
      return '/activity'
    case 'level_up':
      return '/profile'
    default:
      return '/'
  }
}

export default function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchNotifications()
    // Poll every 30 seconds
    const interval = setInterval(fetchNotifications, 30000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications')
      if (res.ok) {
        const data = await res.json()
        setNotifications(data.notifications)
        setUnreadCount(data.unreadCount)
      }
    } catch (err) {
      console.error('Error fetching notifications:', err)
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

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.read) {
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
    setIsOpen(false)
  }

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg hover:bg-white/5 transition-colors"
      >
        <Bell className="w-5 h-5 text-slate-300" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4.5 h-4.5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center min-w-[18px] h-[18px] px-1">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 max-h-96 overflow-y-auto bg-forest-800 border border-forest-600/50 rounded-xl shadow-2xl z-50">
          <div className="flex items-center justify-between p-3 border-b border-forest-700/50">
            <h3 className="text-sm font-semibold text-slate-200">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-xs text-emerald-400 hover:text-emerald-300"
              >
                Mark all read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="p-6 text-center text-slate-400 text-sm">
              No notifications yet
            </div>
          ) : (
            <div>
              {notifications.slice(0, 20).map(notification => {
                const Icon = typeIcons[notification.type] || Bell
                const colorClass = typeColors[notification.type] || 'text-slate-400 bg-slate-500/20'
                const href = getNotificationHref(notification)

                return (
                  <Link
                    key={notification.id}
                    href={href}
                    onClick={() => handleNotificationClick(notification)}
                  >
                    <div className={`flex items-start space-x-3 p-3 hover:bg-white/5 transition-colors border-b border-forest-700/20 ${
                      !notification.read ? 'bg-emerald-500/5' : ''
                    }`}>
                      <div className={`p-1.5 rounded-full flex-shrink-0 ${colorClass}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-xs leading-relaxed ${!notification.read ? 'text-slate-200' : 'text-slate-400'}`}>
                          {notification.message}
                        </p>
                        <span className="text-[10px] text-slate-500 mt-0.5 block">
                          {timeAgo(notification.created_at)}
                        </span>
                      </div>
                      {!notification.read && (
                        <div className="w-2 h-2 bg-emerald-400 rounded-full flex-shrink-0 mt-1" />
                      )}
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
