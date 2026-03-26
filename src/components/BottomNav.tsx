'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  HomeIcon,
  MapIcon,
  UserIcon,
} from '@heroicons/react/24/outline'
import {
  HomeIcon as HomeIconFilled,
  MapIcon as MapIconFilled,
  UserIcon as UserIconFilled,
} from '@heroicons/react/24/solid'
import { Activity, Users, Trophy, Bell } from 'lucide-react'

const navigation = [
  {
    name: 'Home',
    href: '/',
    icon: HomeIcon,
    iconFilled: HomeIconFilled,
  },
  {
    name: 'Quests',
    href: '/quests',
    icon: MapIcon,
    iconFilled: MapIconFilled,
  },
  {
    name: 'Rewards',
    href: '/rewards',
    icon: Trophy,
    iconFilled: Trophy,
    matchPaths: ['/rewards', '/shop', '/leaderboard'],
  },
  {
    name: 'Friends',
    href: '/friends',
    icon: Users,
    iconFilled: Users,
  },
  {
    name: 'Profile',
    href: '/profile',
    icon: UserIcon,
    iconFilled: UserIconFilled,
  },
]

export default function BottomNav() {
  const pathname = usePathname()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    fetchUnreadCount()
    const interval = setInterval(fetchUnreadCount, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchUnreadCount = async () => {
    try {
      const res = await fetch('/api/notifications')
      if (res.ok) {
        const data = await res.json()
        setUnreadCount(data.unreadCount)
      }
    } catch {
      // Silently fail
    }
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 glass-nav safe-bottom">
      <div className="flex items-center justify-around py-2">
        {navigation.map((item) => {
          const matchPaths = (item as any).matchPaths || [item.href]
          const isActive = matchPaths.some((p: string) => pathname === p || pathname?.startsWith(p + '/'))
          const IconComponent = isActive ? item.iconFilled : item.icon

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`relative flex flex-col items-center justify-center p-2 rounded-lg transition-all duration-200 min-w-[60px] ${
                isActive
                  ? 'text-indigo-400 bg-indigo-500/10'
                  : 'text-slate-400 hover:text-slate-300 hover:bg-white/5 active:scale-95'
              }`}
            >
              <div className="relative">
                <IconComponent className="w-6 h-6 mb-1" />
                {/* Show notification badge on Friends tab */}
                {item.name === 'Friends' && unreadCount > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[16px] h-[16px] bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-1">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </div>
              <span className={`text-xs font-medium ${isActive ? 'text-indigo-400' : 'text-slate-400'}`}>
                {item.name}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
