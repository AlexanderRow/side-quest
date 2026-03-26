'use client'

import { useSearchParams, useRouter } from 'next/navigation'
import { Flame, Star, Clock, TrendingUp, Copy } from 'lucide-react'

const SORT_OPTIONS = [
  { key: 'hot', label: 'Hot', icon: Flame },
  { key: 'top', label: 'Top', icon: Star },
  { key: 'new', label: 'New', icon: Clock },
  { key: 'rising', label: 'Rising', icon: TrendingUp },
  { key: 'most_cloned', label: 'Most Quested', icon: Copy }
]

const TIME_FILTERS = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
  { key: 'all', label: 'All Time' }
]

export default function SortBar() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const currentSort = searchParams?.get('sort') || 'new'
  const currentTime = searchParams?.get('time') || 'all'

  const updateSort = (sort: string) => {
    const params = new URLSearchParams(searchParams?.toString() ?? '')
    params.set('sort', sort)
    if (sort !== 'top') params.delete('time')
    router.push(`/feed?${params.toString()}`)
  }

  const updateTime = (time: string) => {
    const params = new URLSearchParams(searchParams?.toString() ?? '')
    params.set('time', time)
    router.push(`/feed?${params.toString()}`)
  }

  return (
    <div className="glass rounded-xl p-3 mb-4">
      <div className="flex space-x-2 overflow-x-auto hide-scrollbar pb-1">
        {SORT_OPTIONS.map(option => {
          const Icon = option.icon
          const isActive = currentSort === option.key

          return (
            <button
              key={option.key}
              onClick={() => updateSort(option.key)}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full whitespace-nowrap min-w-fit transition-all duration-200 text-sm ${
                isActive
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-medium'
                  : 'bg-forest-700/50 hover:bg-forest-600/50 text-slate-400 hover:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{option.label}</span>
            </button>
          )
        })}
      </div>

      {currentSort === 'top' && (
        <div className="mt-3 pt-3 border-t border-forest-700/50">
          <div className="flex space-x-2 overflow-x-auto hide-scrollbar">
            {TIME_FILTERS.map(filter => {
              const isActive = currentTime === filter.key
              return (
                <button
                  key={filter.key}
                  onClick={() => updateTime(filter.key)}
                  className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-all duration-200 ${
                    isActive
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      : 'bg-forest-800/50 hover:bg-forest-700/50 text-slate-500 hover:text-slate-400'
                  }`}
                >
                  {filter.label}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
