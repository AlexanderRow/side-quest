import { database } from '@/lib/database'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Clock, Star, Calendar, User, Copy, ChevronUp, ChevronDown, Sword } from 'lucide-react'
import MilestoneCard from '@/components/MilestoneCard'

interface QuestDetails {
  id: number
  title: string
  description: string
  category: string
  status: string
  total_xp_reward: number
  coin_reward: number
  created_at: string
  completed_at?: string
  upvotes: number
  downvotes: number
  times_cloned: number
  author_username: string
  author_level: number
}

interface Milestone {
  id: number
  quest_id: number
  title: string
  order_index: number
  is_completed: boolean
  xp_reward: number
  completed_at?: string
  tasks: Task[]
}

interface Task {
  id: number
  milestone_id: number
  title: string
  is_completed: boolean
  xp_reward: number
  completed_at?: string
}

const categoryGradients: Record<string, string> = {
  Health: 'from-emerald-500 to-emerald-600',
  Learning: 'from-blue-500 to-blue-600',
  Social: 'from-purple-500 to-purple-600',
  Creative: 'from-pink-500 to-pink-600',
  Career: 'from-amber-500 to-amber-600',
  default: 'from-slate-500 to-slate-600',
}

async function getQuestDetails(questId: string): Promise<QuestDetails | null> {
  try {
    const db = database()
    const quest = db.prepare(`
      SELECT q.*, u.username as author_username, u.level as author_level
      FROM quests q LEFT JOIN users u ON q.user_id = u.id
      WHERE q.id = ? AND q.visibility = 'public'
    `).get(questId) as any
    return quest || null
  } catch {
    return null
  }
}

async function getQuestMilestones(questId: string): Promise<Milestone[]> {
  try {
    const db = database()
    const milestones = db.prepare('SELECT * FROM milestones WHERE quest_id = ? ORDER BY order_index ASC').all(questId) as any[]
    return milestones.map(milestone => {
      const tasks = db.prepare('SELECT * FROM tasks WHERE milestone_id = ? ORDER BY id ASC').all(milestone.id) as any[]
      return { ...milestone, tasks }
    })
  } catch {
    return []
  }
}

function calculateProgress(milestones: Milestone[]) {
  const totalTasks = milestones.reduce((sum, m) => sum + m.tasks.length, 0)
  const completedTasks = milestones.reduce((sum, m) => sum + m.tasks.filter(t => t.is_completed).length, 0)
  const totalMilestones = milestones.length
  const completedMilestones = milestones.filter(m => m.is_completed).length
  const progressPercentage = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0
  return { totalTasks, completedTasks, totalMilestones, completedMilestones, progressPercentage }
}

export default async function PublicQuestDetailPage({ params }: { params: { id: string } }) {
  const [quest, milestones] = await Promise.all([
    getQuestDetails(params.id),
    getQuestMilestones(params.id)
  ])

  if (!quest) notFound()

  const progress = calculateProgress(milestones)
  const gradient = categoryGradients[quest.category as keyof typeof categoryGradients] || categoryGradients.default
  const voteScore = quest.upvotes - quest.downvotes

  return (
    <div className="min-h-screen p-4 lg:p-8">
      {/* Back nav */}
      <div className="flex items-center space-x-4 mb-6">
        <Link href="/feed" className="p-2 hover:bg-white/10 rounded-lg transition-colors">
          <ArrowLeft className="w-5 h-5 text-slate-400" />
        </Link>
        <span className={`px-3 py-1 rounded-full text-xs font-medium bg-gradient-to-r ${gradient} text-white`}>
          {quest.category}
        </span>
      </div>

      <div className="lg:grid lg:grid-cols-3 lg:gap-8">
        {/* Main */}
        <div className="lg:col-span-2">
          <div className="glass-card mb-6">
            <h1 className="text-2xl font-bold text-white mb-2">{quest.title}</h1>
            {quest.description && <p className="text-slate-400 leading-relaxed mb-4">{quest.description}</p>}

            {/* Author */}
            <div className="flex items-center justify-between mb-4 pb-4 border-b border-white/10">
              <div className="flex items-center space-x-3">
                <div className={`w-10 h-10 bg-gradient-to-br ${gradient} rounded-full flex items-center justify-center`}>
                  <User className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-slate-200 font-medium">{quest.author_username}</div>
                  <div className="text-xs text-amber-400/70">Level {quest.author_level}</div>
                </div>
              </div>
              <span className="text-xs text-slate-500 flex items-center"><Calendar className="w-3 h-3 mr-1" />{new Date(quest.created_at).toLocaleDateString()}</span>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-4 gap-3 mb-4">
              <div className="stat-card">
                <div className="text-lg font-bold text-emerald-400">{progress.completedTasks}</div>
                <div className="text-[10px] text-slate-500 uppercase">Tasks</div>
              </div>
              <div className="stat-card">
                <div className="text-lg font-bold text-blue-400">{progress.completedMilestones}</div>
                <div className="text-[10px] text-slate-500 uppercase">Milestones</div>
              </div>
              <div className="stat-card">
                <div className="text-lg font-bold text-amber-400">{quest.total_xp_reward}</div>
                <div className="text-[10px] text-slate-500 uppercase">XP</div>
              </div>
              <div className="stat-card">
                <div className="text-lg font-bold text-lime-400">{Math.round(progress.progressPercentage)}%</div>
                <div className="text-[10px] text-slate-500 uppercase">Done</div>
              </div>
            </div>

            {/* Progress bar */}
            <div className="progress-bar h-3 mb-4">
              <div className={`h-full rounded-full bg-gradient-to-r ${gradient} transition-all duration-700 relative overflow-hidden`} style={{ width: `${progress.progressPercentage}%` }}>
                <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent" />
              </div>
            </div>

            {/* Community & clone */}
            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-1">
                  <ChevronUp className="w-5 h-5 text-slate-500" />
                  <span className={`text-sm font-bold ${voteScore > 0 ? 'text-emerald-400' : voteScore < 0 ? 'text-red-400' : 'text-slate-500'}`}>
                    {voteScore}
                  </span>
                  <ChevronDown className="w-5 h-5 text-slate-500" />
                </div>
                <span className="text-sm text-slate-500">{quest.times_cloned} adventurers</span>
              </div>
              <button className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-emerald-500 to-lime-500 hover:from-emerald-600 hover:to-lime-600 text-forest-900 font-bold rounded-lg transition-all active:scale-95">
                <Copy className="w-4 h-4" />
                <span>Clone Quest</span>
              </button>
            </div>
          </div>

          {/* Milestones */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center">
                <Sword className="w-5 h-5 text-emerald-400 mr-2" />
                Quest Breakdown
              </h2>
              <span className="text-sm text-slate-500">{progress.completedMilestones}/{progress.totalMilestones} milestones</span>
            </div>

            {milestones.length === 0 ? (
              <div className="glass-card text-center py-10">
                <Clock className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                <p className="text-slate-400">No milestones yet</p>
              </div>
            ) : (
              milestones.map((milestone, index) => (
                <MilestoneCard
                  key={milestone.id}
                  milestone={milestone}
                  questCategory={quest.category}
                  isFirst={index === 0}
                  isLast={index === milestones.length - 1}
                />
              ))
            )}
          </section>
        </div>

        {/* Right sidebar */}
        <div className="hidden lg:block">
          <div className="sticky top-8 space-y-4">
            <div className="glass-card">
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">Quest Info</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">Author</span><span className="text-slate-200">{quest.author_username}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Category</span><span className="text-slate-200">{quest.category}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">XP Reward</span><span className="text-amber-400">{quest.total_xp_reward}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Coins</span><span className="text-emerald-400">{quest.coin_reward}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Cloned by</span><span className="text-slate-200">{quest.times_cloned}</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
