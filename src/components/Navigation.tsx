'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { Home, Activity, Map, Users, User, Compass, Trophy, Plus, Rss, Bell } from 'lucide-react'
import NotificationBell from './NotificationBell'

const navigation = [
  { name: 'Home', href: '/', icon: Home },
  { name: 'Feed', href: '/feed', icon: Rss },
  { name: 'Quests', href: '/quests', icon: Map },
  { name: 'Activity', href: '/activity', icon: Activity },
  { name: 'Profile', href: '/profile', icon: User },
]

const sidebarExtra = [
  { name: 'Friends', href: '/friends', icon: Users },
  { name: 'Notifications', href: '/notifications', icon: Bell },
  { name: 'Rewards', href: '/rewards', icon: Trophy },
]

export default function Navigation() {
  const pathname = usePathname()

  return (
    <>
      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 glass-nav safe-bottom lg:hidden">
        <div className="flex items-center justify-around py-2">
          {navigation.map((item) => {
            const isActive = pathname === item.href
            const Icon = item.icon

            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex flex-col items-center justify-center p-2 rounded-lg transition-all duration-200 min-w-[56px] ${
                  isActive
                    ? 'text-emerald-400'
                    : 'text-slate-400 hover:text-slate-300 active:scale-95'
                }`}
              >
                <div className={`p-1 rounded-lg ${isActive ? 'bg-emerald-500/15' : ''}`}>
                  <Icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 2} />
                </div>
                <span className={`text-[10px] mt-0.5 font-medium ${isActive ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {item.name}
                </span>
              </Link>
            )
          })}
        </div>
      </nav>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:bg-forest-950/80 lg:backdrop-blur-md lg:border-r lg:border-emerald-500/10 lg:z-50">
        {/* Logo */}
        <div className="flex items-center px-6 py-5 border-b border-emerald-500/10">
          <Compass className="w-7 h-7 text-emerald-400 mr-3" />
          <h1 className="text-xl font-bold bg-gradient-to-r from-emerald-400 to-lime-400 bg-clip-text text-transparent">
            Side Quest
          </h1>
        </div>

        {/* Main Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-3 mb-3">
            Main
          </div>
          {navigation.map((item) => {
            const isActive = pathname === item.href
            const Icon = item.icon

            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
              >
                <Icon className={`w-5 h-5 mr-3 ${isActive ? 'text-emerald-400' : 'text-slate-500 group-hover:text-slate-300'}`} strokeWidth={isActive ? 2.5 : 2} />
                <span className="font-medium">{item.name}</span>
                {isActive && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-400" />
                )}
              </Link>
            )
          })}

          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-3 mt-6 mb-3">
            More
          </div>
          {sidebarExtra.map((item) => {
            const isActive = pathname === item.href
            const Icon = item.icon

            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
              >
                <Icon className={`w-5 h-5 mr-3 ${isActive ? 'text-emerald-400' : 'text-slate-500 group-hover:text-slate-300'}`} strokeWidth={isActive ? 2.5 : 2} />
                <span className="font-medium">{item.name}</span>
              </Link>
            )
          })}
        </nav>

        {/* Create Quest Button */}
        <div className="p-4 border-t border-emerald-500/10">
          <Link
            href="/quests/new"
            className="flex items-center justify-center w-full px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-lime-500 hover:from-emerald-600 hover:to-lime-600 text-forest-900 font-bold transition-all duration-200 shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 active:scale-95"
          >
            <Plus className="w-5 h-5 mr-2" />
            New Quest
          </Link>
        </div>

        {/* Notification area */}
        <div className="px-4 pb-4">
          <div className="flex items-center justify-between glass rounded-lg px-3 py-2">
            <span className="text-xs text-slate-500">Notifications</span>
            <NotificationBell />
          </div>
        </div>
      </aside>
    </>
  )
}
