import { Suspense } from 'react'
import Link from 'next/link'
import { database } from '@/lib/database'
import FeedHeader from '@/components/FeedHeader'
import QuestCard from '@/components/QuestCard'
import FloatingActionButton from '@/components/FloatingActionButton'
import { Sword, Compass, ArrowRight } from 'lucide-react'

interface UserStats {
  id: number
  username: string
  total_xp: number
  level: number
  current_streak: number
}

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
  totalTasks: number
  completedTasks: number
  progress: number
}

async function getUserStats(): Promise<UserStats | null> {
  try {
    const db = database()
    const user = db.prepare('SELECT * FROM users WHERE id = 1').get() as any
    return user || null
  } catch {
    return null
  }
}

async function getActiveQuests(): Promise<Quest[]> {
  try {
    const db = database()
    const quests = db.prepare(`
      SELECT
        q.*,
        COUNT(t.id) as totalTasks,
        COUNT(CASE WHEN t.is_completed = 1 THEN 1 END) as completedTasks
      FROM quests q
      LEFT JOIN milestones m ON q.id = m.quest_id
      LEFT JOIN tasks t ON m.id = t.milestone_id
      WHERE q.user_id = 1 AND q.status != 'completed'
      GROUP BY q.id
      ORDER BY q.created_at DESC
      LIMIT 6
    `).all() as any[]

    return quests.map(quest => ({
      ...quest,
      progress: quest.totalTasks > 0 ? (quest.completedTasks / quest.totalTasks) * 100 : 0
    }))
  } catch {
    return []
  }
}

async function getRecentlyCompleted(): Promise<Quest[]> {
  try {
    const db = database()
    const quests = db.prepare(`
      SELECT
        q.*,
        COUNT(t.id) as totalTasks,
        COUNT(CASE WHEN t.is_completed = 1 THEN 1 END) as completedTasks
      FROM quests q
      LEFT JOIN milestones m ON q.id = m.quest_id
      LEFT JOIN tasks t ON m.id = t.milestone_id
      WHERE q.user_id = 1 AND q.status = 'completed'
      GROUP BY q.id
      ORDER BY q.completed_at DESC
      LIMIT 3
    `).all() as any[]

    return quests.map(quest => ({
      ...quest,
      progress: 100
    }))
  } catch {
    return []
  }
}

async function getQuestCounts(): Promise<{ active: number; completed: number }> {
  try {
    const db = database()
    const active = db.prepare("SELECT COUNT(*) as count FROM quests WHERE user_id = 1 AND status != 'completed'").get() as any
    const completed = db.prepare("SELECT COUNT(*) as count FROM quests WHERE user_id = 1 AND status = 'completed'").get() as any
    return { active: active?.count || 0, completed: completed?.count || 0 }
  } catch {
    return { active: 0, completed: 0 }
  }
}

export default async function HomePage() {
  const [userStats, activeQuests, recentlyCompleted, counts] = await Promise.all([
    getUserStats(),
    getActiveQuests(),
    getRecentlyCompleted(),
    getQuestCounts()
  ])

  const stats = userStats || {
    id: 1,
    username: 'Adventurer',
    total_xp: 0,
    level: 1,
    current_streak: 0
  }

  return (
    <div className="min-h-screen p-4 lg:p-8">
      {/* Header with stats */}
      <FeedHeader
        user={stats}
        activeQuests={counts.active}
        completedQuests={counts.completed}
      />

      {/* Start New Quest CTA */}
      <Link
        href="/quests/new"
        className="block mb-8 p-4 rounded-xl bg-gradient-to-r from-emerald-500/20 to-lime-500/20 border border-emerald-500/30 hover:from-emerald-500/30 hover:to-lime-500/30 transition-all duration-200 group"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-500 to-lime-500 flex items-center justify-center">
              <Sword className="w-5 h-5 text-forest-900" />
            </div>
            <div>
              <h3 className="font-bold text-white">Start a New Quest</h3>
              <p className="text-sm text-emerald-400/70">Every great adventure begins with a single step</p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-emerald-400 group-hover:translate-x-1 transition-transform" />
        </div>
      </Link>

      {/* Active Quests */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white flex items-center">
            <Compass className="w-5 h-5 text-emerald-400 mr-2" />
            Active Quests
          </h2>
          {activeQuests.length > 0 && (
            <Link href="/quests" className="text-sm text-emerald-400 hover:text-emerald-300 transition-colors">
              View all →
            </Link>
          )}
        </div>

        {activeQuests.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {activeQuests.map((quest) => (
              <QuestCard
                key={quest.id}
                quest={{
                  ...quest,
                  progress_percentage: quest.progress,
                  completed_tasks: quest.completedTasks,
                  total_tasks: quest.totalTasks,
                }}
                variant="home"
              />
            ))}
          </div>
        ) : (
          <div className="glass-card text-center py-10">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-3">
              <Compass className="w-7 h-7 text-emerald-400/50" />
            </div>
            <h3 className="text-base font-semibold text-slate-300 mb-1">No quests yet? Every hero starts somewhere!</h3>
            <p className="text-sm text-slate-500 mb-4">Create your first quest and begin your adventure.</p>
            <Link href="/quests/new" className="btn-primary inline-flex items-center">
              <Sword className="w-4 h-4 mr-2" />
              Create Quest
            </Link>
          </div>
        )}
      </section>

      {/* Recently Completed */}
      {recentlyCompleted.length > 0 && (
        <section className="mb-8">
          <h2 className="text-lg font-bold text-white flex items-center mb-4">
            <span className="text-amber-400 mr-2">✦</span>
            Recently Completed
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {recentlyCompleted.map((quest) => (
              <QuestCard
                key={quest.id}
                quest={{
                  ...quest,
                  progress_percentage: 100,
                  completed_tasks: quest.totalTasks,
                  total_tasks: quest.totalTasks,
                }}
                variant="compact"
              />
            ))}
          </div>
        </section>
      )}

      {/* Browse Community */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white">Browse Community</h2>
          <Link href="/feed" className="text-sm text-emerald-400 hover:text-emerald-300 transition-colors">
            View feed →
          </Link>
        </div>
        <div className="glass-card text-center py-8">
          <p className="text-slate-400 text-sm mb-3">Discover quests shared by other adventurers</p>
          <Link href="/feed" className="btn-secondary inline-flex items-center text-sm">
            <Compass className="w-4 h-4 mr-2" />
            Explore Feed
          </Link>
        </div>
      </section>

      <FloatingActionButton />
    </div>
  )
}
