'use client'

import { useState, useRef } from 'react'
import { Check, Star, Clock, Camera, Share2, X, Loader2, ChevronDown, ChevronUp, Image } from 'lucide-react'

interface Task {
  id: number
  milestone_id: number
  title: string
  is_completed: boolean
  xp_reward: number
  completed_at?: string
  proof_url?: string
  shared_to_feed?: boolean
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

interface MilestoneCardProps {
  milestone: Milestone
  questCategory: string
  isFirst?: boolean
  isLast?: boolean
}

const categoryColors = {
  Health: 'from-emerald-500 to-emerald-600',
  Learning: 'from-blue-500 to-blue-600',
  Social: 'from-purple-500 to-purple-600',
  Creative: 'from-pink-500 to-pink-600',
  Career: 'from-amber-500 to-amber-600',
  default: 'from-emerald-500 to-lime-500'
}

export default function MilestoneCard({
  milestone,
  questCategory,
  isFirst = false,
  isLast = false
}: MilestoneCardProps) {
  const [isExpanded, setIsExpanded] = useState(true)
  const [tasks, setTasks] = useState<Task[]>(milestone.tasks)
  const [milestoneCompleted, setMilestoneCompleted] = useState(milestone.is_completed)

  // Proof drawer state
  const [drawerTask, setDrawerTask] = useState<Task | null>(null)
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [proofPreview, setProofPreview] = useState<string | null>(null)
  const [shareToFeed, setShareToFeed] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const completedTasks = tasks.filter(task => task.is_completed).length
  const totalTasks = tasks.length
  const progress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0

  const categoryColor = categoryColors[questCategory as keyof typeof categoryColors] || categoryColors.default

  const handleTaskClick = (task: Task) => {
    // Find current state from our local tasks array
    const currentTask = tasks.find(t => t.id === task.id)
    if (!currentTask) return

    if (currentTask.is_completed) {
      // If already completed, just toggle it off directly
      toggleTask(currentTask, false)
      return
    }
    // Show the proof drawer for uncompleted tasks
    setDrawerTask(currentTask)
    setProofFile(null)
    setProofPreview(null)
    setShareToFeed(false)
  }

  const toggleTask = async (task: Task, completing: boolean) => {
    // Optimistically update local state immediately
    setTasks(prev => prev.map(t =>
      t.id === task.id
        ? { ...t, is_completed: completing, completed_at: completing ? new Date().toISOString() : undefined }
        : t
    ))
    if (!completing) {
      setMilestoneCompleted(false)
    }

    try {
      const response = await fetch(`/api/tasks/${task.id}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })

      if (response.ok) {
        const data = await response.json()
        if (data.milestoneCompleted) {
          setMilestoneCompleted(true)
        }
      } else {
        // Revert on failure
        setTasks(prev => prev.map(t =>
          t.id === task.id
            ? { ...t, is_completed: !completing, completed_at: task.completed_at }
            : t
        ))
      }
    } catch (error) {
      console.error('Error toggling task:', error)
      // Revert on error
      setTasks(prev => prev.map(t =>
        t.id === task.id
          ? { ...t, is_completed: !completing, completed_at: task.completed_at }
          : t
      ))
    }
  }

  const handleProofFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setProofFile(file)
      const reader = new FileReader()
      reader.onloadend = () => setProofPreview(reader.result as string)
      reader.readAsDataURL(file)
    }
  }

  const handleDrawerDone = async () => {
    if (!drawerTask) return
    setIsSubmitting(true)

    try {
      // First toggle the task complete
      await toggleTask(drawerTask, true)

      // If there's a proof file, upload it
      if (proofFile) {
        const formData = new FormData()
        formData.append('file', proofFile)
        formData.append('shared_to_feed', shareToFeed.toString())

        await fetch(`/api/tasks/${drawerTask.id}/proof`, {
          method: 'POST',
          body: formData
        })
      } else if (shareToFeed) {
        // Save shared_to_feed even without a proof file
        await fetch(`/api/tasks/${drawerTask.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ shared_to_feed: true })
        })
      }
    } catch (error) {
      console.error('Error completing task:', error)
    } finally {
      setIsSubmitting(false)
      setDrawerTask(null)
      setProofFile(null)
      setProofPreview(null)
    }
  }

  const handleDrawerClose = () => {
    setDrawerTask(null)
    setProofFile(null)
    setProofPreview(null)
  }

  return (
    <>
      <div className="glass-card">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="flex items-center space-x-3 mb-2">
              <h3 className="font-semibold text-slate-100">{milestone.title}</h3>
              {milestoneCompleted && (
                <div className="flex items-center space-x-1 text-emerald-400">
                  <Check className="w-5 h-5" />
                  <span className="text-xs font-medium">Complete</span>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-4 text-sm text-slate-400">
              <span>{completedTasks}/{totalTasks} tasks</span>
              <div className="flex items-center space-x-1">
                <Star className="w-4 h-4 text-amber-400" />
                <span className="text-amber-400">+{milestone.xp_reward} XP</span>
              </div>
              {milestoneCompleted && milestone.completed_at && (
                <span className="text-emerald-400 text-xs">
                  Completed {new Date(milestone.completed_at).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors"
          >
            {isExpanded ? (
              <ChevronUp className="w-5 h-5 text-slate-400" />
            ) : (
              <ChevronDown className="w-5 h-5 text-slate-400" />
            )}
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-slate-400">Progress</span>
            <span className="text-slate-300">{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-forest-700 rounded-full h-2">
            <div
              className={`h-2 rounded-full bg-gradient-to-r ${categoryColor} transition-all duration-500`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Tasks */}
        {isExpanded && (
          <div className="space-y-2">
            <div className="text-sm text-slate-400 mb-3">Tasks</div>
            {tasks.length === 0 ? (
              <div className="text-center py-6 text-slate-500">
                <Clock className="w-8 h-8 mx-auto mb-2" />
                <p>No tasks in this milestone</p>
              </div>
            ) : (
              tasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center space-x-3 p-3 rounded-lg bg-forest-800/50 hover:bg-forest-700/50 transition-colors cursor-pointer"
                  onClick={() => handleTaskClick(task)}
                >
                  <div className={`flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                    task.is_completed
                      ? 'bg-emerald-500 border-emerald-500'
                      : 'border-slate-500 hover:border-slate-400'
                  }`}>
                    {task.is_completed && (
                      <Check className="w-3 h-3 text-white" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className={`text-sm ${
                          task.is_completed
                            ? 'text-slate-400 line-through'
                            : 'text-slate-200'
                        }`}>
                          {task.title}
                        </span>
                        {task.proof_url && (
                          <Image className="w-3 h-3 text-indigo-400" />
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-amber-400">+{task.xp_reward} XP</span>
                        {task.is_completed && task.completed_at && (
                          <span className="text-xs text-emerald-400">
                            {new Date(task.completed_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Proof Drawer / Bottom Sheet */}
      {drawerTask && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={handleDrawerClose}
          />

          {/* Drawer */}
          <div className="relative w-full max-w-lg bg-forest-800 border-t border-forest-700 rounded-t-2xl p-6 pb-24 animate-slide-up">
            {/* Handle */}
            <div className="w-12 h-1 bg-slate-600 rounded-full mx-auto mb-6" />

            {/* Close button */}
            <button
              onClick={handleDrawerClose}
              className="absolute top-4 right-4 p-2 hover:bg-forest-700 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-slate-400" />
            </button>

            {/* Header */}
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <Check className="w-8 h-8 text-emerald-400" />
              </div>
              <h3 className="text-xl font-bold text-slate-100">Task Complete!</h3>
              <p className="text-amber-400 font-medium mt-1">+{drawerTask.xp_reward} XP</p>
              <p className="text-sm text-slate-400 mt-2">{drawerTask.title}</p>
            </div>

            {/* Proof Upload */}
            <div className="mb-6">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleProofFileChange}
                className="hidden"
              />

              {proofPreview ? (
                <div className="relative rounded-xl overflow-hidden mb-3">
                  {proofFile?.type.startsWith('video/') ? (
                    <video src={proofPreview} className="w-full max-h-48 object-cover rounded-xl" controls />
                  ) : (
                    <img src={proofPreview} alt="Proof" className="w-full max-h-48 object-cover rounded-xl" />
                  )}
                  <button
                    onClick={() => { setProofFile(null); setProofPreview(null); }}
                    className="absolute top-2 right-2 p-1 bg-black/50 rounded-full"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full p-4 border-2 border-dashed border-forest-600 rounded-xl hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all text-center"
                >
                  <Camera className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                  <span className="text-sm text-slate-400">Add proof photo or video</span>
                  <span className="text-xs text-slate-500 block mt-1">(optional)</span>
                </button>
              )}
            </div>

            {/* Share to Feed Toggle */}
            <div className="flex items-center justify-between p-4 glass rounded-xl mb-6">
              <div className="flex items-center space-x-3">
                <Share2 className="w-5 h-5 text-indigo-400" />
                <div>
                  <div className="text-sm font-medium text-slate-200">Share to Feed</div>
                  <div className="text-xs text-slate-400">Let others see your achievement</div>
                </div>
              </div>
              <button
                onClick={() => setShareToFeed(!shareToFeed)}
                className={`relative w-12 h-7 rounded-full transition-colors ${
                  shareToFeed ? 'bg-indigo-600' : 'bg-slate-600'
                }`}
              >
                <div className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-transform ${
                  shareToFeed ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>

            {/* Done Button */}
            <button
              onClick={handleDrawerDone}
              disabled={isSubmitting}
              className="w-full btn-primary py-3 text-lg font-semibold flex items-center justify-center space-x-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Completing...</span>
                </>
              ) : (
                <span>Done</span>
              )}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
