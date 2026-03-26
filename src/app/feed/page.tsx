'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import SortBar from '@/components/SortBar'
import FeedQuestCard from '@/components/FeedQuestCard'
import FeedPostCard from '@/components/FeedPostCard'
import { Rss, Compass, Loader2, Users } from 'lucide-react'
import Link from 'next/link'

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

interface FeedPost {
  id: number
  quest_id: number
  user_id: number
  shared_at: string
  proof_text: string | null
  proof_image_path: string | null
  likes: number
  quest_title: string
  quest_description: string
  quest_category: string
  total_xp_reward: number
  quest_completed_at: string | null
  username: string
  user_level: number
  total_tasks: number
  completed_tasks: number
}

function FeedPageContent() {
  const searchParams = useSearchParams()
  const [tab, setTab] = useState<'community' | 'shared'>('community')
  const [feedFilter, setFeedFilter] = useState<'everyone' | 'friends'>('everyone')
  const [quests, setQuests] = useState<Quest[]>([])
  const [feedPosts, setFeedPosts] = useState<FeedPost[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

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

  const fetchFeedPosts = useCallback(async (pageNum: number, append: boolean = false, filter: string = 'everyone') => {
    setLoading(true)
    try {
      const res = await fetch(`/api/feed?page=${pageNum}&filter=${filter}`)
      if (res.ok) {
        const data = await res.json()
        if (append) {
          setFeedPosts(prev => [...prev, ...data])
        } else {
          setFeedPosts(data)
        }
        setHasMore(data.length >= 20)
      }
    } catch (err) {
      console.error('Error fetching feed posts:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setPage(1)
    if (tab === 'community') {
      fetchQuests(1)
    } else {
      fetchFeedPosts(1, false, feedFilter)
    }
  }, [tab, sort, time, feedFilter, fetchQuests, fetchFeedPosts])

  const loadMore = () => {
    const nextPage = page + 1
    setPage(nextPage)
    if (tab === 'community') {
      fetchQuests(nextPage, true)
    } else {
      fetchFeedPosts(nextPage, true, feedFilter)
    }
  }

  return (
    <div className="min-h-screen p-4 lg:p-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center">
          <Rss className="w-6 h-6 text-emerald-400 mr-2" />
          <span className="bg-gradient-to-r from-emerald-400 to-lime-400 bg-clip-text text-transparent">
            Quest Feed
          </span>
        </h1>
        <p className="text-sm text-slate-500 mt-1">Discover and celebrate adventures</p>
      </div>

      {/* Tab Switcher */}
      <div className="flex space-x-2 mb-6">
        <button
          onClick={() => setTab('community')}
          className={`flex-1 py-2.5 rounded-lg font-medium text-sm transition-all ${
            tab === 'community'
              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
              : 'glass text-slate-400 hover:text-slate-300'
          }`}
        >
          <Compass className="w-4 h-4 inline mr-1.5" />
          Community Quests
        </button>
        <button
          onClick={() => setTab('shared')}
          className={`flex-1 py-2.5 rounded-lg font-medium text-sm transition-all ${
            tab === 'shared'
              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
              : 'glass text-slate-400 hover:text-slate-300'
          }`}
        >
          <Rss className="w-4 h-4 inline mr-1.5" />
          Shared Completions
        </button>
      </div>

      {/* Content */}
      {tab === 'community' && (
        <>
          <SortBar />
          <div className="space-y-3">
            {!loading && quests.length === 0 ? (
              <EmptyFeedState />
            ) : (
              quests.map((quest) => (
                <FeedQuestCard key={quest.id} quest={quest} />
              ))
            )}
          </div>
        </>
      )}

      {tab === 'shared' && (
        <>
        {/* Feed Filter: Everyone / Friends Only */}
        <div className="flex space-x-2 mb-4">
          <button
            onClick={() => setFeedFilter('everyone')}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
              feedFilter === 'everyone'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'glass text-slate-400 hover:text-slate-300'
            }`}
          >
            <Compass className="w-3 h-3 inline mr-1" />
            Everyone
          </button>
          <button
            onClick={() => setFeedFilter('friends')}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
              feedFilter === 'friends'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'glass text-slate-400 hover:text-slate-300'
            }`}
          >
            <Users className="w-3 h-3 inline mr-1" />
            Friends Only
          </button>
        </div>
        <div className="space-y-4">
          {!loading && feedPosts.length === 0 ? (
            <div className="glass-card text-center py-10">
              <Rss className="w-10 h-10 text-emerald-400/30 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-300 mb-1">
                {feedFilter === 'friends' ? 'No friend activity yet' : 'No shared quests yet'}
              </h3>
              <p className="text-sm text-slate-500">
                {feedFilter === 'friends'
                  ? 'Add some friends to see their quests here!'
                  : 'Complete a quest and share it to see it here!'}
              </p>
            </div>
          ) : (
            feedPosts.map((post) => (
              <FeedPostCard key={post.id} post={post} />
            ))
          )}
        </div>
        </>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
        </div>
      )}

      {/* Load More */}
      {hasMore && !loading && (quests.length > 0 || feedPosts.length > 0) && (
        <div className="mt-8 text-center">
          <button onClick={loadMore} className="btn-secondary">
            Load More
          </button>
        </div>
      )}
    </div>
  )
}

function EmptyFeedState() {
  return (
    <div className="glass-card text-center py-10">
      <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-3">
        <Compass className="w-7 h-7 text-emerald-400/50" />
      </div>
      <h3 className="text-base font-semibold text-slate-300 mb-1">No quests found</h3>
      <p className="text-sm text-slate-500 mb-4">Be the first to share an adventure!</p>
      <Link href="/quests/new" className="btn-primary inline-flex items-center text-sm">
        Create Quest
      </Link>
    </div>
  )
}

export default function FeedPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen p-4 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
      </div>
    }>
      <FeedPageContent />
    </Suspense>
  )
}
