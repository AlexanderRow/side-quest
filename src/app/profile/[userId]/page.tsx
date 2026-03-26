import { database } from '@/lib/database'
import { calculateLevel, getLevelTitle, getCurrentLevelProgress } from '@/lib/xp-system'
import Link from 'next/link'
import FriendActionButton from '@/components/FriendActionButton'
import { Swords, Flame, Trophy, Target } from 'lucide-react'

interface PageProps {
  params: Promise<{ userId: string }>
}

async function getPublicProfile(userId: number) {
  const db = database()
  const currentUserId = 1 // TODO: Get from auth

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as any
  if (!user) return null

  // Get public quests
  const quests = db.prepare(`
    SELECT
      q.id, q.title, q.description, q.category, q.status, q.total_xp_reward, q.created_at,
      COUNT(t.id) as totalTasks,
      COUNT(CASE WHEN t.is_completed = 1 THEN 1 END) as completedTasks
    FROM quests q
    LEFT JOIN milestones m ON q.id = m.quest_id
    LEFT JOIN tasks t ON m.id = t.milestone_id
    WHERE q.user_id = ? AND q.visibility = 'public'
    GROUP BY q.id
    ORDER BY q.created_at DESC
  `).all(userId) as any[]

  // Get badges
  const badges = db.prepare(`
    SELECT b.id, b.name, b.description, b.icon, ub.earned_at
    FROM badges b
    JOIN user_badges ub ON b.id = ub.badge_id
    WHERE ub.user_id = ?
    ORDER BY ub.earned_at DESC
  `).all(userId) as any[]

  // Get stats
  const stats = db.prepare(`
    SELECT
      COUNT(CASE WHEN q.status = 'completed' THEN 1 END) as quests_completed,
      COUNT(*) as total_quests
    FROM quests q WHERE q.user_id = ?
  `).get(userId) as any

  const taskStats = db.prepare(`
    SELECT
      COUNT(CASE WHEN t.is_completed = 1 THEN 1 END) as tasks_completed,
      COUNT(*) as total_tasks
    FROM tasks t
    JOIN milestones m ON t.milestone_id = m.id
    JOIN quests q ON m.quest_id = q.id
    WHERE q.user_id = ?
  `).get(userId) as any

  // Get friendship status
  const friendship = db.prepare(`
    SELECT id, status, requester_id, addressee_id
    FROM friendships
    WHERE (requester_id = ? AND addressee_id = ?)
       OR (requester_id = ? AND addressee_id = ?)
  `).get(currentUserId, userId, userId, currentUserId) as any

  // Get current user stats for comparison
  const currentUser = db.prepare('SELECT * FROM users WHERE id = ?').get(currentUserId) as any

  const currentUserStats = db.prepare(`
    SELECT
      COUNT(CASE WHEN q.status = 'completed' THEN 1 END) as quests_completed,
      COUNT(*) as total_quests
    FROM quests q WHERE q.user_id = ?
  `).get(currentUserId) as any

  const currentUserTaskStats = db.prepare(`
    SELECT
      COUNT(CASE WHEN t.is_completed = 1 THEN 1 END) as tasks_completed,
      COUNT(*) as total_tasks
    FROM tasks t
    JOIN milestones m ON t.milestone_id = m.id
    JOIN quests q ON m.quest_id = q.id
    WHERE q.user_id = ?
  `).get(currentUserId) as any

  // Find mutual quests (quests both users are doing, based on title match)
  const mutualQuests = db.prepare(`
    SELECT q1.title, q1.category, q1.id as their_quest_id
    FROM quests q1
    WHERE q1.user_id = ? AND q1.visibility = 'public' AND q1.status = 'active'
    AND q1.title IN (
      SELECT q2.title FROM quests q2
      WHERE q2.user_id = ? AND q2.status = 'active'
    )
  `).all(userId, currentUserId) as any[]

  return {
    user,
    quests: quests.map((q: any) => ({
      ...q,
      progress: q.totalTasks > 0 ? Math.round((q.completedTasks / q.totalTasks) * 100) : 0,
    })),
    badges,
    stats: {
      quests_completed: stats?.quests_completed || 0,
      total_quests: stats?.total_quests || 0,
      tasks_completed: taskStats?.tasks_completed || 0,
      total_tasks: taskStats?.total_tasks || 0,
    },
    friendship: friendship
      ? {
          id: friendship.id,
          status: friendship.status,
          isSender: friendship.requester_id === currentUserId,
        }
      : null,
    currentUser: {
      level: calculateLevel(currentUser?.total_xp || 0),
      total_xp: currentUser?.total_xp || 0,
      current_streak: currentUser?.current_streak || 0,
      quests_completed: currentUserStats?.quests_completed || 0,
      tasks_completed: currentUserTaskStats?.tasks_completed || 0,
    },
    mutualQuests,
  }
}

const categoryColors: Record<string, string> = {
  Health: 'bg-emerald-500/20 text-emerald-300',
  Learning: 'bg-blue-500/20 text-blue-300',
  Social: 'bg-purple-500/20 text-purple-300',
  Creative: 'bg-pink-500/20 text-pink-300',
  Career: 'bg-orange-500/20 text-orange-300',
}

function StatCompare({ label, yours, theirs, icon }: { label: string; yours: number; theirs: number; icon: string }) {
  const diff = theirs - yours
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-xs text-slate-500">{label}</span>
      <div className="flex items-center space-x-3">
        <span className="text-xs font-medium text-slate-400 w-10 text-right">{yours}</span>
        <span className="text-[10px] text-slate-600">YOU</span>
        <div className="w-px h-4 bg-slate-700" />
        <span className="text-[10px] text-slate-600">THEM</span>
        <span className={`text-xs font-medium w-10 ${diff > 0 ? 'text-emerald-400' : diff < 0 ? 'text-red-400' : 'text-slate-400'}`}>{theirs}</span>
      </div>
    </div>
  )
}

export default async function PublicProfilePage({ params }: PageProps) {
  const { userId } = await params
  const profileUserId = parseInt(userId)
  const currentUserId = 1 // TODO: Get from auth

  // Redirect to own profile if viewing self
  if (profileUserId === currentUserId) {
    return (
      <div className="min-h-screen p-4 pt-8 pb-24">
        <div className="text-center py-12">
          <p className="text-slate-400 mb-4">This is your profile!</p>
          <Link href="/profile" className="btn-primary text-sm">Go to My Profile</Link>
        </div>
      </div>
    )
  }

  const data = await getPublicProfile(profileUserId)

  if (!data) {
    return (
      <div className="min-h-screen p-4 pt-8 pb-24">
        <div className="text-center py-12">
          <p className="text-slate-400">User not found</p>
          <Link href="/friends" className="text-emerald-400 hover:text-emerald-300 text-sm mt-2 inline-block">
            Back to Friends
          </Link>
        </div>
      </div>
    )
  }

  const { user, quests, badges, stats, friendship, currentUser, mutualQuests } = data
  const level = calculateLevel(user.total_xp)
  const title = getLevelTitle(level)
  const levelProgress = getCurrentLevelProgress(user.total_xp)
  const isFriend = friendship?.status === 'accepted'

  return (
    <div className="min-h-screen p-4 pt-8 pb-24">
      {/* Back link */}
      <Link href="/friends" className="text-sm text-slate-400 hover:text-slate-300 mb-4 inline-block">
        &larr; Back
      </Link>

      {/* Profile Header */}
      <div className="glass-card mb-6">
        <div className="flex items-start space-x-4 mb-4">
          <div className="relative">
            <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-xl font-bold text-white">
              {user.username.charAt(0).toUpperCase()}
            </div>
            <div className="absolute -bottom-1 -right-1 bg-amber-500 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center">
              {level}
            </div>
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-slate-100">{user.username}</h1>
            <p className="text-slate-400 text-sm mb-2">{title}</p>
            <div className="flex items-center space-x-3 text-xs text-slate-400">
              <span className="text-amber-400">{user.total_xp.toLocaleString()} XP</span>
              {user.current_streak > 0 && (
                <span className="text-orange-400 flex items-center">
                  <Flame className="w-3 h-3 mr-0.5" />
                  {user.current_streak}d streak
                </span>
              )}
            </div>
          </div>
        </div>

        {/* XP Progress */}
        <div className="mb-4">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-400">Level {level}</span>
            <span className="text-amber-400">{levelProgress.progressPercentage}%</span>
          </div>
          <div className="w-full bg-slate-700 rounded-full h-1.5">
            <div
              className="bg-gradient-to-r from-amber-500 to-yellow-400 h-1.5 rounded-full"
              style={{ width: `${levelProgress.progressPercentage}%` }}
            />
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="text-center">
            <div className="text-lg font-bold text-emerald-400">{stats.quests_completed}</div>
            <div className="text-xs text-slate-400">Quests</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-blue-400">{stats.tasks_completed}</div>
            <div className="text-xs text-slate-400">Tasks</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-purple-400">{badges.length}</div>
            <div className="text-xs text-slate-400">Badges</div>
          </div>
        </div>

        {/* Friend action button */}
        <FriendActionButton
          targetUserId={profileUserId}
          friendship={friendship}
        />
      </div>

      {/* Stat Comparison (only visible to friends) */}
      {isFriend && (
        <div className="glass-card mb-6">
          <h2 className="text-sm font-semibold text-slate-200 mb-3 flex items-center">
            <Swords className="w-4 h-4 mr-2 text-amber-400" />
            Stats Comparison
          </h2>
          <div className="divide-y divide-forest-700/50">
            <StatCompare label="Level" yours={currentUser.level} theirs={level} icon="⚔️" />
            <StatCompare label="Total XP" yours={currentUser.total_xp} theirs={user.total_xp} icon="✨" />
            <StatCompare label="Streak" yours={currentUser.current_streak} theirs={user.current_streak} icon="🔥" />
            <StatCompare label="Quests Done" yours={currentUser.quests_completed} theirs={stats.quests_completed} icon="🏆" />
            <StatCompare label="Tasks Done" yours={currentUser.tasks_completed} theirs={stats.tasks_completed} icon="✅" />
          </div>
        </div>
      )}

      {/* Mutual Quests */}
      {isFriend && mutualQuests.length > 0 && (
        <div className="glass-card mb-6">
          <h2 className="text-sm font-semibold text-slate-200 mb-3 flex items-center">
            <Target className="w-4 h-4 mr-2 text-emerald-400" />
            Mutual Quests
            <span className="ml-2 text-xs text-slate-500">({mutualQuests.length})</span>
          </h2>
          <div className="space-y-2">
            {mutualQuests.map((quest: any) => (
              <div key={quest.their_quest_id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
                <div className="flex items-center space-x-2">
                  <span className="text-emerald-400 text-sm">⚔️</span>
                  <span className="text-sm text-slate-300">{quest.title}</span>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${categoryColors[quest.category] || 'bg-slate-500/20 text-slate-300'}`}>
                  {quest.category}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Badges */}
      {badges.length > 0 && (
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-slate-100 mb-3 flex items-center">
            <Trophy className="w-5 h-5 mr-2 text-amber-400" />
            Badges
          </h2>
          <div className="grid grid-cols-4 gap-3">
            {badges.map((badge: any) => (
              <div key={badge.id} className="glass-card text-center py-3 px-2">
                <div className="text-2xl mb-1">{badge.icon}</div>
                <div className="text-xs text-slate-300 font-medium truncate">{badge.name}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Public Quests */}
      <div>
        <h2 className="text-lg font-semibold text-slate-100 mb-3">Public Quests</h2>
        {quests.length === 0 ? (
          <div className="glass-card text-center py-8 text-slate-400 text-sm">
            No public quests yet
          </div>
        ) : (
          <div className="space-y-3">
            {quests.map((quest: any) => {
              const isMutual = mutualQuests.some((mq: any) => mq.title === quest.title)
              return (
                <div key={quest.id} className={`glass-card ${isMutual ? 'border-emerald-500/20' : ''}`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2 flex-1 min-w-0">
                      <h3 className="font-medium text-slate-100 text-sm truncate">{quest.title}</h3>
                      {isMutual && (
                        <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-full whitespace-nowrap">
                          Mutual
                        </span>
                      )}
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ml-2 ${categoryColors[quest.category] || 'bg-slate-500/20 text-slate-300'}`}>
                      {quest.category}
                    </span>
                  </div>
                  {quest.description && (
                    <p className="text-xs text-slate-400 mb-2 line-clamp-2">{quest.description}</p>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">
                      {quest.completedTasks}/{quest.totalTasks} tasks
                    </span>
                    <div className="flex items-center space-x-2">
                      <div className="w-20 bg-slate-700 rounded-full h-1.5">
                        <div
                          className="bg-emerald-500 h-1.5 rounded-full"
                          style={{ width: `${quest.progress}%` }}
                        />
                      </div>
                      <span className="text-xs text-slate-400">{quest.progress}%</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
