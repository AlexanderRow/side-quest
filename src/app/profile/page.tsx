import { database } from '@/lib/database'
import { calculateLevel, getLevelTitle, getCurrentLevelProgress } from '@/lib/xp-system'
import LevelBadge from '@/components/LevelBadge'
import Link from 'next/link'
import { Trophy, Flame, CheckCircle, Map, Star, BarChart3, Calendar, Settings, Pencil, Sword, User, Shield } from 'lucide-react'

interface UserProfile {
  id: number
  username: string
  total_xp: number
  level: number
  coins: number
  current_streak: number
  streak_shields: number
  created_at: string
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

interface UserStats {
  quests_completed: number
  total_quests: number
  active_quests: number
  tasks_completed: number
  total_tasks: number
  earned_badges: number
}

interface Badge {
  id: number
  name: string
  description: string
  icon: string
  earned_at: string
}

async function getProfileData() {
  try {
    const db = database()
    const user = db.prepare('SELECT * FROM users WHERE id = 1').get() as any
    if (!user) return null

    const quests = db.prepare(`
      SELECT q.*, COUNT(t.id) as totalTasks, COUNT(CASE WHEN t.is_completed = 1 THEN 1 END) as completedTasks
      FROM quests q LEFT JOIN milestones m ON q.id = m.quest_id LEFT JOIN tasks t ON m.id = t.milestone_id
      WHERE q.user_id = 1 GROUP BY q.id ORDER BY q.created_at DESC
    `).all() as any[]

    return {
      user,
      quests: quests.map((q: any) => ({ ...q, progress: q.totalTasks > 0 ? Math.round((q.completedTasks / q.totalTasks) * 100) : 0 }))
    }
  } catch {
    return null
  }
}

async function getUserStats(): Promise<UserStats> {
  try {
    const db = database()
    const qs = db.prepare("SELECT COUNT(CASE WHEN status='completed' THEN 1 END) as qc, COUNT(*) as tq, COUNT(CASE WHEN status='active' THEN 1 END) as aq FROM quests WHERE user_id=1").get() as any
    const ts = db.prepare("SELECT COUNT(CASE WHEN t.is_completed=1 THEN 1 END) as tc, COUNT(*) as tt FROM tasks t JOIN milestones m ON t.milestone_id=m.id JOIN quests q ON m.quest_id=q.id WHERE q.user_id=1").get() as any
    const bc = db.prepare("SELECT COUNT(*) as eb FROM user_badges WHERE user_id=1").get() as any
    return { quests_completed: qs?.qc || 0, total_quests: qs?.tq || 0, active_quests: qs?.aq || 0, tasks_completed: ts?.tc || 0, total_tasks: ts?.tt || 0, earned_badges: bc?.eb || 0 }
  } catch {
    return { quests_completed: 0, total_quests: 0, active_quests: 0, tasks_completed: 0, total_tasks: 0, earned_badges: 0 }
  }
}

async function getUserBadges(): Promise<Badge[]> {
  try {
    const db = database()
    return db.prepare("SELECT b.*, ub.earned_at FROM badges b JOIN user_badges ub ON b.id=ub.badge_id WHERE ub.user_id=1 ORDER BY ub.earned_at DESC LIMIT 4").all() as any[] || []
  } catch {
    return []
  }
}

export default async function ProfilePage() {
  const [profileData, stats, badges] = await Promise.all([getProfileData(), getUserStats(), getUserBadges()])

  if (!profileData?.user) {
    return (
      <div className="min-h-screen p-4 flex items-center justify-center">
        <div className="text-center">
          <User className="w-16 h-16 mx-auto mb-4 text-slate-500" />
          <p className="text-slate-400">User profile not found</p>
        </div>
      </div>
    )
  }

  const { user, quests } = profileData
  const level = calculateLevel(user.total_xp)
  const title = getLevelTitle(level)
  const levelProgress = getCurrentLevelProgress(user.total_xp)
  const initial = user.username.charAt(0).toUpperCase()
  const taskRate = stats.total_tasks > 0 ? (stats.tasks_completed / stats.total_tasks) * 100 : 0
  const questRate = stats.total_quests > 0 ? (stats.quests_completed / stats.total_quests) * 100 : 0

  return (
    <div className="min-h-screen p-4 lg:p-8">
      {/* Profile Header */}
      <div className="glass-card quest-glow-completed mb-6">
        <div className="flex items-start space-x-4 mb-6">
          <div className="relative">
            <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-lime-500 rounded-full flex items-center justify-center shadow-lg text-2xl font-bold text-forest-900">
              {initial}
            </div>
            <div className="absolute -bottom-1 -right-1">
              <LevelBadge level={level} size="sm" />
            </div>
          </div>

          <div className="flex-1">
            <div className="flex items-center space-x-2 mb-1">
              <h1 className="text-2xl font-bold text-white">{user.username}</h1>
              <button className="p-1 hover:bg-white/10 rounded-lg transition-colors">
                <Pencil className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <p className="text-emerald-400/70 mb-3">{title}</p>

            <div className="space-y-2 mb-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-400">Level {level}</span>
                <span className="text-amber-400">{levelProgress.progressXp.toLocaleString()} / {(levelProgress.nextLevelXp - levelProgress.currentLevelXp).toLocaleString()} XP</span>
              </div>
              <div className="progress-bar h-2">
                <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-700 glow-gold" style={{ width: `${levelProgress.progressPercentage}%` }} />
              </div>
            </div>

            <div className="flex items-center flex-wrap gap-3 text-sm">
              <span className="flex items-center text-amber-400"><Star className="w-4 h-4 mr-1" />{user.coins.toLocaleString()}</span>
              <span className="flex items-center text-orange-400"><Flame className="w-4 h-4 mr-1" />{user.current_streak} day streak</span>
              <span className="flex items-center text-blue-400"><Shield className="w-4 h-4 mr-1" />{user.streak_shields}/3 shields</span>
              <span className="flex items-center text-slate-500"><Calendar className="w-4 h-4 mr-1" />Since {new Date(user.created_at).getFullYear()}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="stat-card"><div className="text-xl font-bold text-emerald-400">{stats.quests_completed}</div><div className="text-[10px] text-slate-500 uppercase">Quests</div></div>
          <div className="stat-card"><div className="text-xl font-bold text-blue-400">{stats.tasks_completed}</div><div className="text-[10px] text-slate-500 uppercase">Tasks</div></div>
          <div className="stat-card"><div className="text-xl font-bold text-purple-400">{stats.earned_badges}</div><div className="text-[10px] text-slate-500 uppercase">Badges</div></div>
        </div>
      </div>

      <div className="lg:grid lg:grid-cols-2 lg:gap-8">
        {/* Left column */}
        <div>
          {/* Stats */}
          <div className="mb-6">
            <h2 className="text-lg font-bold text-white flex items-center mb-4">
              <BarChart3 className="w-5 h-5 text-emerald-400 mr-2" />Statistics
            </h2>
            <div className="glass-card space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="stat-card"><div className="flex items-center justify-center mb-1"><Sword className="w-4 h-4 text-emerald-400" /></div><div className="text-lg font-bold text-emerald-400">{stats.active_quests}</div><div className="text-[10px] text-slate-500 uppercase">Active</div></div>
                <div className="stat-card"><div className="flex items-center justify-center mb-1"><Flame className="w-4 h-4 text-orange-400" /></div><div className="text-lg font-bold text-orange-400">{user.current_streak}</div><div className="text-[10px] text-slate-500 uppercase">Streak</div></div>
              </div>
              <div className="space-y-3">
                <div><div className="flex justify-between text-sm mb-1"><span className="text-slate-500">Task Completion</span><span className="text-slate-300">{Math.round(taskRate)}%</span></div><div className="progress-bar"><div className="progress-fill" style={{ width: `${taskRate}%` }} /></div></div>
                <div><div className="flex justify-between text-sm mb-1"><span className="text-slate-500">Quest Completion</span><span className="text-slate-300">{Math.round(questRate)}%</span></div><div className="progress-bar"><div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-blue-400 transition-all duration-500" style={{ width: `${questRate}%` }} /></div></div>
              </div>
            </div>
          </div>

          {/* Badges */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white flex items-center"><Trophy className="w-5 h-5 text-amber-400 mr-2" />Badges</h2>
              {badges.length > 0 && <Link href="/rewards" className="text-sm text-emerald-400 hover:text-emerald-300">View all</Link>}
            </div>
            <div className="glass-card">
              {badges.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <Trophy className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No badges earned yet!</p>
                  <p className="text-xs mt-1">Complete quests to earn badges.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {badges.map(badge => (
                    <div key={badge.id} className="text-center">
                      <div className="w-14 h-14 mx-auto mb-2 bg-gradient-to-br from-amber-400 to-amber-600 rounded-full flex items-center justify-center text-xl shadow-lg">{badge.icon}</div>
                      <h3 className="font-medium text-slate-200 text-sm">{badge.name}</h3>
                      <p className="text-xs text-slate-500 line-clamp-1">{badge.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div>
          {/* Recent Quests */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white flex items-center"><Map className="w-5 h-5 text-emerald-400 mr-2" />My Quests</h2>
              <Link href="/quests" className="text-sm text-emerald-400 hover:text-emerald-300">View all</Link>
            </div>
            <div className="space-y-3">
              {quests.length === 0 ? (
                <div className="glass-card text-center py-8">
                  <Map className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                  <p className="text-sm text-slate-400 mb-3">No quests yet. Start your adventure!</p>
                  <Link href="/quests/new" className="btn-primary inline-flex items-center text-sm"><Plus className="w-4 h-4 mr-1" />Create Quest</Link>
                </div>
              ) : (
                quests.slice(0, 5).map(quest => (
                  <Link key={quest.id} href={`/quests/${quest.id}`}>
                    <div className="glass-card hover:bg-white/10 transition-all cursor-pointer">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-white truncate text-sm">{quest.title}</h3>
                        {quest.status === 'completed' ? (
                          <CheckCircle className="w-4 h-4 text-amber-400 flex-shrink-0 ml-2" />
                        ) : (
                          <span className="text-xs text-emerald-400">{quest.progress}%</span>
                        )}
                      </div>
                      {quest.status !== 'completed' && (
                        <div className="progress-bar h-1.5">
                          <div className="progress-fill h-full" style={{ width: `${quest.progress}%` }} />
                        </div>
                      )}
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Settings */}
          <div>
            <h2 className="text-lg font-bold text-white flex items-center mb-4">
              <Settings className="w-5 h-5 text-slate-400 mr-2" />Settings
            </h2>
            <div className="glass-card space-y-1">
              {['Edit Profile', 'Notifications', 'Privacy'].map(item => (
                <button key={item} className="w-full flex items-center justify-between p-3 hover:bg-white/5 rounded-lg transition-colors text-sm text-slate-300">{item}<Pencil className="w-3 h-3 text-slate-500" /></button>
              ))}
              <button className="w-full text-left p-3 hover:bg-white/5 rounded-lg transition-colors text-sm text-red-400">Sign Out</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Plus({ className }: { className?: string }) {
  return <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
}
