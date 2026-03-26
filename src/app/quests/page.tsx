'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Plus, Map, CheckCircle, Clock, Copy, Sword, Compass } from 'lucide-react'
import QuestCard from '@/components/QuestCard'

interface Quest {
  id: number
  title: string
  description: string
  category: string
  status: string
  total_xp_reward: number
  coin_reward: number
  created_at: string
  completed_at?: string
  completedTasks: number
  totalTasks: number
  progress: number
}

export default function QuestsPage() {
  const [activeFilter, setActiveFilter] = useState<'active' | 'completed' | 'cloned'>('active')
  const [quests, setQuests] = useState<Quest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [counts, setCounts] = useState({ active: 0, completed: 0, cloned: 0 })

  const fetchQuests = async (filter: string) => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/quests/mine?filter=${filter}`)
      if (response.ok) {
        const data = await response.json()
        setQuests(data)
      }
    } catch (error) {
      console.error('Error fetching quests:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchCounts = async () => {
    try {
      const filters = ['active', 'completed', 'cloned']
      const results = await Promise.all(
        filters.map(filter => fetch(`/api/quests/mine?filter=${filter}`).then(r => r.json()))
      )
      setCounts({
        active: results[0].length || 0,
        completed: results[1].length || 0,
        cloned: results[2].length || 0
      })
    } catch (error) {
      console.error('Error fetching counts:', error)
    }
  }

  useEffect(() => {
    fetchQuests(activeFilter)
    fetchCounts()
  }, [activeFilter])

  const totalQuests = counts.active + counts.completed + counts.cloned
  const completionRate = totalQuests > 0 ? Math.round((counts.completed / totalQuests) * 100) : 0

  const filterConfig = [
    { key: 'active', label: 'Active', count: counts.active, icon: Clock, color: 'text-emerald-400' },
    { key: 'completed', label: 'Completed', count: counts.completed, icon: CheckCircle, color: 'text-amber-400' },
    { key: 'cloned', label: 'Cloned', count: counts.cloned, icon: Copy, color: 'text-blue-400' },
  ]

  return (
    <div className="min-h-screen p-4 lg:p-8">
      <header className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-white flex items-center">
            <Map className="w-6 h-6 text-emerald-400 mr-2" />
            My Quests
          </h1>
          <Link href="/quests/new" className="btn-primary inline-flex items-center">
            <Plus className="w-4 h-4 mr-1" />
            New Quest
          </Link>
        </div>

        {/* Quest Overview */}
        <div className="glass-card mb-6">
          <div className="grid grid-cols-4 gap-3">
            <div className="stat-card">
              <div className="text-xl font-bold text-emerald-400">{counts.active}</div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wide">Active</div>
            </div>
            <div className="stat-card">
              <div className="text-xl font-bold text-amber-400">{counts.completed}</div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wide">Done</div>
            </div>
            <div className="stat-card">
              <div className="text-xl font-bold text-blue-400">{counts.cloned}</div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wide">Cloned</div>
            </div>
            <div className="stat-card">
              <div className="text-xl font-bold text-lime-400">{completionRate}%</div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wide">Success</div>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex space-x-2 mb-4">
          {filterConfig.map(({ key, label, count, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveFilter(key as any)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 ${
                activeFilter === key
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'glass text-slate-400 hover:text-slate-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
              {count > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-xs font-bold ${
                  activeFilter === key ? 'bg-emerald-500/20 text-emerald-400' : 'bg-forest-700 text-slate-400'
                }`}>
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>
      </header>

      <main>
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="glass-card animate-pulse">
                <div className="space-y-3">
                  <div className="w-3/4 h-6 bg-forest-700 rounded" />
                  <div className="w-20 h-5 bg-forest-700 rounded-full" />
                  <div className="w-full h-4 bg-forest-700 rounded" />
                  <div className="w-full h-2 bg-forest-700 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : quests.length === 0 ? (
          <div className="glass-card text-center py-10">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-3">
              <Compass className="w-7 h-7 text-emerald-400/50" />
            </div>
            <h3 className="text-base font-semibold text-slate-300 mb-1">
              {activeFilter === 'active' && "No quests yet? Every hero starts somewhere!"}
              {activeFilter === 'completed' && "No completed quests yet. Keep adventuring!"}
              {activeFilter === 'cloned' && "No cloned quests. Explore the feed to find quests!"}
            </h3>
            <p className="text-sm text-slate-500 mb-4">
              {activeFilter === 'active' && "Create your first quest and begin your adventure."}
            </p>
            {activeFilter === 'active' && (
              <Link href="/quests/new" className="btn-primary inline-flex items-center">
                <Sword className="w-4 h-4 mr-2" />
                Create Quest
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quests.map((quest) => (
              <QuestCard
                key={quest.id}
                quest={{
                  ...quest,
                  progress_percentage: quest.progress,
                  completed_tasks: quest.completedTasks,
                  total_tasks: quest.totalTasks,
                }}
                variant="default"
              />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
