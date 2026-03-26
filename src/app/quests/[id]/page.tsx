import { database } from '@/lib/database'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Clock, CheckCircle, Star, Trophy, Calendar, Sword, Share2 } from 'lucide-react'
import MilestoneCard from '@/components/MilestoneCard'
import QuestShareButton from '@/components/QuestShareButton'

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

interface QuestProgress {
  totalTasks: number
  completedTasks: number
  totalMilestones: number
  completedMilestones: number
  progressPercentage: number
  earnedXp: number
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
    const quest = db.prepare('SELECT * FROM quests WHERE id = ? AND user_id = 1').get(questId) as any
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

function calculateProgress(milestones: Milestone[]): QuestProgress {
  const totalTasks = milestones.reduce((sum, m) => sum + m.tasks.length, 0)
  const completedTasks = milestones.reduce((sum, m) => sum + m.tasks.filter(t => t.is_completed).length, 0)
  const totalMilestones = milestones.length
  const completedMilestones = milestones.filter(m => m.is_completed).length
  const progressPercentage = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0
  const earnedXp = milestones.reduce((sum, m) => {
    const taskXp = m.tasks.filter(t => t.is_completed).reduce((s, t) => s + t.xp_reward, 0)
    const milestoneXp = m.is_completed ? m.xp_reward : 0
    return sum + taskXp + milestoneXp
  }, 0)

  return { totalTasks, completedTasks, totalMilestones, completedMilestones, progressPercentage, earnedXp }
}

export default async function QuestDetailPage({ params }: { params: { id: string } }) {
  const [quest, milestones] = await Promise.all([
    getQuestDetails(params.id),
    getQuestMilestones(params.id)
  ])

  if (!quest) notFound()

  const progress = calculateProgress(milestones)
  const gradient = categoryGradients[quest.category as keyof typeof categoryGradients] || categoryGradients.default
  const isCompleted = quest.status === 'completed'

  return (
    <div className="min-h-screen p-4 lg:p-8">
      {/* Back nav */}
      <div className="flex items-center space-x-4 mb-6">
        <Link href="/quests" className="p-2 hover:bg-white/10 rounded-lg transition-colors">
          <ArrowLeft className="w-5 h-5 text-slate-400" />
        </Link>
        <span className={`px-3 py-1 rounded-full text-xs font-medium bg-gradient-to-r ${gradient} text-white`}>
          {quest.category}
        </span>
        {isCompleted && <CheckCircle className="w-5 h-5 text-amber-400" />}
      </div>

      {/* Desktop: two-column layout */}
      <div className="lg:grid lg:grid-cols-3 lg:gap-8">
        {/* Main content */}
        <div className="lg:col-span-2">
          {/* Quest header card */}
          <div className={`glass-card mb-6 ${isCompleted ? 'quest-glow-completed' : ''}`}>
            <h1 className="text-2xl font-bold text-white mb-2">{quest.title}</h1>
            {quest.description && (
              <p className="text-slate-400 leading-relaxed mb-4">{quest.description}</p>
            )}

            {/* Stats grid */}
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
                <div className="text-lg font-bold text-amber-400">{progress.earnedXp}</div>
                <div className="text-[10px] text-slate-500 uppercase">XP Earned</div>
              </div>
              <div className="stat-card">
                <div className="text-lg font-bold text-lime-400">{Math.round(progress.progressPercentage)}%</div>
                <div className="text-[10px] text-slate-500 uppercase">Done</div>
              </div>
            </div>

            {/* Progress bar */}
            <div className="space-y-1.5 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Quest Progress</span>
                <span className="text-slate-300">{progress.completedTasks}/{progress.totalTasks} tasks</span>
              </div>
              <div className="progress-bar h-3">
                <div className={`h-full rounded-full bg-gradient-to-r ${gradient} transition-all duration-700 ease-out relative overflow-hidden`} style={{ width: `${progress.progressPercentage}%` }}>
                  <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent" />
                </div>
              </div>
            </div>

            {/* Rewards & actions */}
            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              <div className="flex items-center space-x-4">
                <span className="xp-badge"><Star className="w-3 h-3 mr-1" />+{quest.total_xp_reward} XP</span>
                <span className="text-sm text-slate-500 flex items-center"><Trophy className="w-3 h-3 mr-1 text-emerald-400" />{quest.coin_reward} coins</span>
              </div>
              <span className="text-xs text-slate-500 flex items-center"><Calendar className="w-3 h-3 mr-1" />{new Date(quest.created_at).toLocaleDateString()}</span>
            </div>

            {/* Completed banner */}
            {isCompleted && quest.completed_at && (
              <div className="mt-4 flex items-center justify-center py-3 bg-gradient-to-r from-amber-500/10 to-yellow-500/10 rounded-lg border border-amber-500/20">
                <CheckCircle className="w-5 h-5 text-amber-400 mr-2" />
                <span className="text-amber-400 font-semibold">Quest Completed!</span>
                <span className="text-amber-400/60 text-xs ml-2">{new Date(quest.completed_at).toLocaleDateString()}</span>
              </div>
            )}
          </div>

          {/* Milestones */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center">
                <Sword className="w-5 h-5 text-emerald-400 mr-2" />
                Milestones
              </h2>
              <span className="text-sm text-slate-500">{progress.completedMilestones}/{progress.totalMilestones}</span>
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

          {/* Share button for completed quests */}
          {isCompleted && (
            <div className="mt-6">
              <QuestShareButton questId={quest.id} questTitle={quest.title} xpReward={quest.total_xp_reward} />
            </div>
          )}
        </div>

        {/* Right sidebar - desktop only */}
        <div className="hidden lg:block">
          <div className="sticky top-8 space-y-4">
            <div className="glass-card">
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">Quest Info</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Category</span>
                  <span className="text-slate-200">{quest.category}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Status</span>
                  <span className={isCompleted ? 'text-amber-400' : 'text-emerald-400'}>
                    {isCompleted ? 'Completed' : 'Active'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Milestones</span>
                  <span className="text-slate-200">{progress.totalMilestones}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Tasks</span>
                  <span className="text-slate-200">{progress.totalTasks}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">XP Reward</span>
                  <span className="text-amber-400">{quest.total_xp_reward}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Coins</span>
                  <span className="text-emerald-400">{quest.coin_reward}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
