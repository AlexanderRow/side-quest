'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { 
  XMarkIcon, 
  PlusIcon, 
  CheckCircleIcon,
  SparklesIcon,
  GlobeAltIcon,
  LockClosedIcon
} from '@heroicons/react/24/solid'

interface QuickAddModalProps {
  isOpen: boolean
  onClose: () => void
}

const CATEGORIES = [
  { value: 'Health', label: 'Health', icon: '💪', color: 'from-red-500 to-red-600' },
  { value: 'Learning', label: 'Learning', icon: '📚', color: 'from-blue-500 to-blue-600' },
  { value: 'Social', label: 'Social', icon: '👥', color: 'from-green-500 to-green-600' },
  { value: 'Creative', label: 'Creative', icon: '🎨', color: 'from-purple-500 to-purple-600' },
  { value: 'Career', label: 'Career', icon: '💼', color: 'from-orange-500 to-orange-600' }
]

export default function QuickAddModal({ isOpen, onClose }: QuickAddModalProps) {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    category: '',
    visibility: 'public' as 'public' | 'private',
    tasks: ['']
  })

  const titleInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen && step === 1) {
      setTimeout(() => {
        titleInputRef.current?.focus()
      }, 100)
    }
  }, [isOpen, step])

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
      // Reset form when modal closes
      setStep(1)
      setFormData({ title: '', category: '', visibility: 'public', tasks: [''] })
      setIsSubmitting(false)
    }

    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  const handleAddTask = () => {
    setFormData(prev => ({
      ...prev,
      tasks: [...prev.tasks, '']
    }))
  }

  const handleUpdateTask = (index: number, value: string) => {
    setFormData(prev => ({
      ...prev,
      tasks: prev.tasks.map((task, i) => i === index ? value : task)
    }))
  }

  const handleRemoveTask = (index: number) => {
    if (formData.tasks.length > 1) {
      setFormData(prev => ({
        ...prev,
        tasks: prev.tasks.filter((_, i) => i !== index)
      }))
    }
  }

  const handleSubmit = async () => {
    if (!formData.title.trim() || !formData.category) return

    const validTasks = formData.tasks.filter(task => task.trim())
    if (validTasks.length === 0) return

    setIsSubmitting(true)

    try {
      const questPayload = {
        title: formData.title,
        category: formData.category,
        visibility: formData.visibility,
        milestones: [{
          title: 'Getting Started',
          order_index: 1,
          xp_reward: 50,
          tasks: validTasks.map(task => ({
            title: task.trim(),
            xp_reward: 15
          }))
        }]
      }

      const response = await fetch('/api/quests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(questPayload)
      })

      if (response.ok) {
        const quest = await response.json()
        onClose()
        router.push(`/quests/${quest.id}`)
        router.refresh()
      } else {
        throw new Error('Failed to create quest')
      }
    } catch (error) {
      console.error('Error creating quick quest:', error)
      alert('Failed to create quest. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="
        relative w-full max-w-md mx-4 mb-4 sm:mb-0
        bg-slate-800/95 backdrop-blur-md
        border border-slate-700/50
        rounded-t-2xl sm:rounded-2xl
        shadow-2xl
        transform transition-all duration-300 ease-out
        animate-slide-up sm:animate-scale-up
      ">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-700/50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center">
              <SparklesIcon className="w-4 h-4 text-white" />
            </div>
            <h2 className="text-lg font-semibold text-white">Quick Quest</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors"
          >
            <XMarkIcon className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        {/* Progress indicator */}
        <div className="px-4 py-2">
          <div className="flex items-center space-x-2">
            {[1, 2, 3, 4].map(num => (
              <div key={num} className="flex items-center">
                <div className={`
                  w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium
                  ${step >= num 
                    ? 'bg-indigo-600 text-white' 
                    : 'bg-slate-700 text-slate-400'
                  }
                `}>
                  {step > num ? <CheckCircleIcon className="w-4 h-4" /> : num}
                </div>
                {num < 4 && (
                  <div className={`
                    w-6 h-0.5 mx-1
                    ${step > num ? 'bg-indigo-600' : 'bg-slate-700'}
                  `} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4 max-h-96 overflow-y-auto">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  What's your quest?
                </label>
                <input
                  ref={titleInputRef}
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  className="
                    w-full px-3 py-3
                    bg-slate-700/50 border border-slate-600
                    rounded-lg text-white placeholder-slate-400
                    focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
                    transition-all duration-200
                  "
                  placeholder="e.g., Learn Spanish basics"
                  maxLength={100}
                />
              </div>
              <div className="text-center">
                <button
                  onClick={() => setStep(2)}
                  disabled={!formData.title.trim()}
                  className="
                    px-6 py-3 bg-indigo-600 hover:bg-indigo-700 
                    disabled:bg-slate-700 disabled:text-slate-500
                    text-white font-medium rounded-lg
                    transition-all duration-200
                    disabled:cursor-not-allowed
                  "
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-3">
                  Choose a category
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {CATEGORIES.map(category => (
                    <button
                      key={category.value}
                      onClick={() => setFormData(prev => ({ ...prev, category: category.value }))}
                      className={`
                        p-3 rounded-lg border transition-all duration-200
                        ${formData.category === category.value
                          ? `bg-gradient-to-r ${category.color} text-white border-transparent shadow-lg`
                          : 'bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-700'
                        }
                      `}
                    >
                      <div className="flex flex-col items-center space-y-1">
                        <span className="text-lg">{category.icon}</span>
                        <span className="text-sm font-medium">{category.label}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={() => setStep(3)}
                  disabled={!formData.category}
                  className="
                    flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 
                    disabled:bg-slate-700 disabled:text-slate-500
                    text-white rounded-lg transition-colors
                    disabled:cursor-not-allowed
                  "
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-3">
                  Who can see this quest?
                </label>
                <div className="space-y-3">
                  <button
                    onClick={() => setFormData(prev => ({ ...prev, visibility: 'public' }))}
                    className={`
                      w-full p-4 rounded-lg border-2 transition-all duration-200
                      ${formData.visibility === 'public'
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : 'border-slate-600 bg-slate-700/50 hover:bg-slate-700'
                      }
                    `}
                  >
                    <div className="flex items-center space-x-3">
                      <GlobeAltIcon className={`w-6 h-6 ${formData.visibility === 'public' ? 'text-emerald-400' : 'text-slate-400'}`} />
                      <div className="text-left">
                        <h3 className={`font-medium ${formData.visibility === 'public' ? 'text-emerald-300' : 'text-slate-300'}`}>
                          Public
                        </h3>
                        <p className="text-sm text-slate-400">
                          Everyone can see and clone
                        </p>
                      </div>
                    </div>
                  </button>
                  
                  <button
                    onClick={() => setFormData(prev => ({ ...prev, visibility: 'private' }))}
                    className={`
                      w-full p-4 rounded-lg border-2 transition-all duration-200
                      ${formData.visibility === 'private'
                        ? 'border-amber-500 bg-amber-500/10'
                        : 'border-slate-600 bg-slate-700/50 hover:bg-slate-700'
                      }
                    `}
                  >
                    <div className="flex items-center space-x-3">
                      <LockClosedIcon className={`w-6 h-6 ${formData.visibility === 'private' ? 'text-amber-400' : 'text-slate-400'}`} />
                      <div className="text-left">
                        <h3 className={`font-medium ${formData.visibility === 'private' ? 'text-amber-300' : 'text-slate-300'}`}>
                          Private
                        </h3>
                        <p className="text-sm text-slate-400">
                          Only you and friends
                        </p>
                      </div>
                    </div>
                  </button>
                </div>
              </div>
              
              <div className="flex space-x-3">
                <button
                  onClick={() => setStep(2)}
                  className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={() => setStep(4)}
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-3">
                  Add some tasks
                </label>
                <div className="space-y-2">
                  {formData.tasks.map((task, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <CheckCircleIcon className="w-4 h-4 text-slate-500 flex-shrink-0" />
                      <input
                        type="text"
                        value={task}
                        onChange={(e) => handleUpdateTask(index, e.target.value)}
                        className="
                          flex-1 px-3 py-2
                          bg-slate-700/50 border border-slate-600
                          rounded-lg text-white placeholder-slate-400
                          focus:outline-none focus:ring-1 focus:ring-indigo-500
                          text-sm
                        "
                        placeholder={`Task ${index + 1}`}
                        maxLength={100}
                      />
                      {formData.tasks.length > 1 && (
                        <button
                          onClick={() => handleRemoveTask(index)}
                          className="p-1 text-red-400 hover:bg-red-500/10 rounded"
                        >
                          <XMarkIcon className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  
                  {formData.tasks.length < 5 && (
                    <button
                      onClick={handleAddTask}
                      className="
                        w-full py-2 px-3
                        border-2 border-dashed border-slate-600 
                        hover:border-slate-500 hover:bg-slate-700/30
                        rounded-lg text-slate-400 hover:text-slate-300
                        transition-all duration-200
                        text-sm flex items-center justify-center space-x-1
                      "
                    >
                      <PlusIcon className="w-4 h-4" />
                      <span>Add task</span>
                    </button>
                  )}
                </div>
              </div>
              
              <div className="flex space-x-3 pt-2">
                <button
                  onClick={() => setStep(3)}
                  className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting || formData.tasks.filter(t => t.trim()).length === 0}
                  className="
                    flex-1 py-3 bg-gradient-to-r from-indigo-600 to-purple-600
                    hover:from-indigo-700 hover:to-purple-700
                    disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-500
                    text-white font-medium rounded-lg
                    transition-all duration-200
                    disabled:cursor-not-allowed
                  "
                >
                  {isSubmitting ? 'Creating...' : 'Create Quest'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        @keyframes slide-up {
          from {
            transform: translateY(100%);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        
        @keyframes scale-up {
          from {
            transform: scale(0.95);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }
        
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
        
        .animate-scale-up {
          animation: scale-up 0.3s ease-out;
        }
      `}</style>
    </div>
  )
}