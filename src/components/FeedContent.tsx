'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import SortBar from './SortBar'
import FeedQuestCard from './FeedQuestCard'

interface Quest {
  id: number
  title: string
  description: string
  category: string
  author_username: string
  author_level: number
  upvotes: number
  downvotes: number
  times_cloned: number
  totalTasks: number
  completedTasks: number
  progress: number
}

export default function FeedContent({ initialQuests }: { initialQuests: Quest[] }) {
  const searchParams = useSearchParams()
  const [quests, setQuests] = useState<Quest[]>(initialQuests)
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(initialQuests.length >= 10)

  const sort = searchParams?.get('sort') || 'new'
  const time = searchParams?.get('time') || 'all'

  const fetchQuests = useCallback(async (pageNum: number, append: boolean = false) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('sort', sort)
      params.set('time', time)
      params.set('page', String(pageNum))
      params.set('visibility', 'public')

      const res = await fetch(`/api/quests?${params.toString()}`)
      if (res.ok) {
        const data = await res.json()
        if (append) {
          setQuests(prev => [...prev, ...data])
        } else {
          setQuests(data)
        }
        setHasMore(data.length >= 10)
      }
    } catch (err) {
      console.error('Error fetching quests:', err)
    } finally {
      setLoading(false)
    }
  }, [sort, time])

  // Re-fetch when sort or time changes
  useEffect(() => {
    setPage(1)
    fetchQuests(1)
  }, [sort, time, fetchQuests])

  const loadMore = () => {
    const nextPage = page + 1
    setPage(nextPage)
    fetchQuests(nextPage, true)
  }

  return (
    <div>
      <SortBar />

      <div className="space-y-4">
        {quests.length > 0 ? (
          quests.map((quest) => (
            <FeedQuestCard key={quest.id} quest={quest} />
          ))
        ) : (
          <div className="glass-card text-center py-12">
            <div className="w-16 h-16 bg-slate-700/50 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-slate-400 text-2xl">🌟</span>
            </div>
            <h3 className="text-lg font-semibold text-slate-300 mb-2">No Quests Found</h3>
            <p className="text-slate-400 mb-4">Be the first to share an adventure with the community!</p>
          </div>
        )}
      </div>

      {hasMore && (
        <div className="mt-8 text-center">
          <button
            onClick={loadMore}
            disabled={loading}
            className="btn-secondary"
          >
            {loading ? 'Loading...' : 'Load More'}
          </button>
        </div>
      )}
    </div>
  )
}
