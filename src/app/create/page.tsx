'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, X, ChevronLeft, Loader2 } from 'lucide-react'
import Link from 'next/link'

interface Task {
  id: string
  title: string
  xp_reward: number
}

interface Milestone {
  id: string
  title: string
  order_index: number
  xp_reward: number
  tasks: Task[]
}

const CATEGORIES = [
  { value: 'Health', label: 'Health', color: 'category-health', icon: '💪' },
  { value: 'Learning', label: 'Learning', color: 'category-learning', icon: '📚' },
  { value: 'Social', label: 'Social', color: 'category-social', icon: '👥' },
  { value: 'Creative', label: 'Creative', color: 'category-creative', icon: '🎨' },
  { value: 'Career', label: 'Career', color: 'category-career', icon: '💼' }
]

export default function CreateQuestPage() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: ''
  })
  const [milestones, setMilestones] = useState<Milestone[]>([
    {
      id: '1',
      title: '',
      order_index: 1,
      xp_reward: 50,
      tasks: []
    }
  ])

  const generateId = () => Date.now().toString() + Math.random().toString(36).substr(2, 9)

  const addMilestone = () => {
    const newMilestone: Milestone = {
      id: generateId(),
      title: '',
      order_index: milestones.length + 1,
      xp_reward: 50,
      tasks: []
    }
    setMilestones([...milestones, newMilestone])
  }

  const removeMilestone = (milestoneId: string) => {
    if (milestones.length === 1) return // Keep at least one milestone
    setMilestones(milestones.filter(m => m.id !== milestoneId))
  }

  const updateMilestone = (milestoneId: string, updates: Partial<Milestone>) => {
    setMilestones(milestones.map(m => 
      m.id === milestoneId ? { ...m, ...updates } : m
    ))
  }

  const addTask = (milestoneId: string) => {
    const newTask: Task = {
      id: generateId(),
      title: '',
      xp_reward: 15
    }
    
    setMilestones(milestones.map(m => 
      m.id === milestoneId 
        ? { ...m, tasks: [...m.tasks, newTask] }
        : m
    ))
  }

  const removeTask = (milestoneId: string, taskId: string) => {
    setMilestones(milestones.map(m => 
      m.id === milestoneId 
        ? { ...m, tasks: m.tasks.filter(t => t.id !== taskId) }
        : m
    ))
  }

  const updateTask = (milestoneId: string, taskId: string, updates: Partial<Task>) => {
    setMilestones(milestones.map(m => 
      m.id === milestoneId 
        ? { 
            ...m, 
            tasks: m.tasks.map(t => 
              t.id === taskId ? { ...t, ...updates } : t
            ) 
          }
        : m
    ))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.title.trim() || !formData.category) {
      alert('Please fill in the quest title and category')
      return
    }

    if (milestones.some(m => !m.title.trim())) {
      alert('Please fill in all milestone titles')
      return
    }

    if (milestones.some(m => m.tasks.some(t => !t.title.trim()))) {
      alert('Please fill in all task titles')
      return
    }

    // Validate at least 1 milestone with 1 task
    const hasValidMilestone = milestones.some(m => m.tasks.length > 0)
    if (!hasValidMilestone) {
      alert('Each milestone must have at least one task')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch('/api/quests/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          category: formData.category,
          milestones: milestones.map(m => ({
            title: m.title,
            order_index: m.order_index,
            xp_reward: m.xp_reward,
            tasks: m.tasks.map(t => ({
              title: t.title,
              xp_reward: t.xp_reward
            }))
          }))
        })
      })

      if (response.ok) {
        const data = await response.json()
        router.push(`/quest/${data.questId}`)
      } else {
        const error = await response.json()
        alert(error.message || 'Failed to create quest')
      }
    } catch (error) {
      console.error('Error creating quest:', error)
      alert('Failed to create quest')
    } finally {
      setIsSubmitting(false)
    }
  }

  const totalTasks = milestones.reduce((sum, m) => sum + m.tasks.length, 0)
  const totalXP = milestones.reduce((sum, m) => 
    sum + m.xp_reward + m.tasks.reduce((taskSum, t) => taskSum + t.xp_reward, 0), 0
  )

  return (
    <div className="container mx-auto px-4 py-6">
      <header className="mb-6">
        <div className="flex items-center space-x-4 mb-4">
          <Link href="/">
            <button className="p-2 hover:bg-white/10 rounded-lg transition-colors">
              <ChevronLeft className="w-5 h-5 text-slate-400" />
            </button>
          </Link>
          <h1 className="text-2xl font-bold text-slate-100">Create Quest</h1>
        </div>
        
        {/* Quest Preview Stats */}
        <div className="glass-card">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-lg font-bold text-indigo-400">{milestones.length}</div>
              <div className="text-xs text-slate-400 uppercase tracking-wide">Milestones</div>
            </div>
            <div>
              <div className="text-lg font-bold text-blue-400">{totalTasks}</div>
              <div className="text-xs text-slate-400 uppercase tracking-wide">Tasks</div>
            </div>
            <div>
              <div className="text-lg font-bold text-amber-400">{totalXP}</div>
              <div className="text-xs text-slate-400 uppercase tracking-wide">Total XP</div>
            </div>
          </div>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="glass-card">
          <h2 className="text-lg font-semibold text-slate-100 mb-4">Quest Details</h2>
          
          <div className="space-y-4">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-slate-300 mb-2">
                Quest Name *
              </label>
              <input
                type="text"
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Enter quest name..."
                maxLength={100}
                required
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-slate-300 mb-2">
                Description
              </label>
              <textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                placeholder="Describe your quest..."
                maxLength={500}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-3">
                Category *
              </label>
              <div className="grid grid-cols-2 gap-3">
                {CATEGORIES.map(category => (
                  <button
                    key={category.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, category: category.value })}
                    className={`p-3 rounded-lg border transition-all duration-200 ${
                      formData.category === category.value
                        ? `${category.color} ring-2 ring-offset-2 ring-offset-slate-900`
                        : 'glass hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <span className="text-lg">{category.icon}</span>
                      <span className="font-medium">{category.label}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Milestones */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-100">Milestones</h2>
            <button
              type="button"
              onClick={addMilestone}
              className="btn-secondary text-sm flex items-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>Add Milestone</span>
            </button>
          </div>

          {milestones.map((milestone, index) => (
            <div key={milestone.id} className="glass-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-medium text-slate-200">
                  Milestone {index + 1}
                </h3>
                {milestones.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeMilestone(milestone.id)}
                    className="p-1 text-red-400 hover:bg-red-500/10 rounded"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <input
                      type="text"
                      value={milestone.title}
                      onChange={(e) => updateMilestone(milestone.id, { title: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Milestone title..."
                      required
                    />
                  </div>
                  <div>
                    <input
                      type="number"
                      value={milestone.xp_reward}
                      onChange={(e) => updateMilestone(milestone.id, { xp_reward: parseInt(e.target.value) || 50 })}
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      min={25}
                      max={200}
                      placeholder="XP"
                    />
                  </div>
                </div>

                {/* Tasks */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-400">Tasks</span>
                    <button
                      type="button"
                      onClick={() => addTask(milestone.id)}
                      className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors flex items-center space-x-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Task</span>
                    </button>
                  </div>

                  {milestone.tasks.length === 0 ? (
                    <div className="text-sm text-slate-500 text-center py-4 border-2 border-dashed border-slate-700 rounded-lg">
                      No tasks yet. Add your first task!
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {milestone.tasks.map(task => (
                        <div key={task.id} className="flex items-center space-x-2 bg-slate-800/50 rounded-lg p-3">
                          <div className="w-4 h-4 rounded border border-slate-500" />
                          <input
                            type="text"
                            value={task.title}
                            onChange={(e) => updateTask(milestone.id, task.id, { title: e.target.value })}
                            className="flex-1 bg-transparent text-slate-100 placeholder-slate-400 focus:outline-none"
                            placeholder="Task description..."
                            required
                          />
                          <input
                            type="number"
                            value={task.xp_reward}
                            onChange={(e) => updateTask(milestone.id, task.id, { xp_reward: parseInt(e.target.value) || 15 })}
                            className="w-16 px-2 py-1 bg-slate-700 text-slate-100 rounded text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            min={5}
                            max={50}
                          />
                          <span className="text-xs text-slate-400">XP</span>
                          <button
                            type="button"
                            onClick={() => removeTask(milestone.id, task.id)}
                            className="p-1 text-red-400 hover:bg-red-500/10 rounded"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Submit Button */}
        <div className="flex space-x-3">
          <Link href="/" className="flex-1">
            <button type="button" className="w-full btn-secondary">
              Cancel
            </button>
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating...</span>
              </>
            ) : (
              <span>Create Quest</span>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}