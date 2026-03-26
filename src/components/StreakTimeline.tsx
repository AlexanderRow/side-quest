'use client'

interface Milestone {
  days: number
  title: string
  completed: boolean
  completedAt?: Date | null
}

interface StreakTimelineProps {
  milestones: Milestone[]
  currentStreak: number
  className?: string
}

export default function StreakTimeline({ 
  milestones, 
  currentStreak,
  className = ''
}: StreakTimelineProps) {
  return (
    <div className={`glass-card ${className}`}>
      <div className="space-y-6">
        {milestones.map((milestone, index) => {
          const isCompleted = milestone.completed
          const isCurrent = currentStreak >= milestone.days && !isCompleted
          const isUpcoming = currentStreak < milestone.days
          
          return (
            <div key={milestone.days} className="relative flex items-center space-x-4">
              {/* Connection line */}
              {index > 0 && (
                <div className="absolute -top-6 left-6 w-0.5 h-6 bg-slate-600" />
              )}
              
              {/* Milestone indicator */}
              <div className={`
                w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm
                relative z-10 transition-all duration-300
                ${isCompleted 
                  ? 'bg-gradient-to-br from-orange-500 to-red-600 text-white shadow-lg animate-pulse-slow' 
                  : isCurrent
                    ? 'bg-gradient-to-br from-orange-400 to-orange-500 text-white shadow-md'
                    : isUpcoming
                      ? 'bg-slate-700 text-slate-400 border-2 border-slate-600'
                      : 'bg-slate-600 text-slate-300'
                }
              `}>
                {isCompleted ? '🔥' : milestone.days}
              </div>
              
              {/* Milestone info */}
              <div className="flex-1">
                <h3 className={`
                  font-semibold mb-1
                  ${isCompleted ? 'text-orange-300' : isCurrent ? 'text-orange-400' : 'text-slate-300'}
                `}>
                  {milestone.title}
                </h3>
                
                <div className="flex items-center space-x-3 text-sm text-slate-400">
                  <span>{milestone.days} day{milestone.days !== 1 ? 's' : ''}</span>
                  
                  {isCompleted && milestone.completedAt && (
                    <span className="text-orange-400">
                      Achieved {milestone.completedAt.toLocaleDateString()}
                    </span>
                  )}
                  
                  {isCurrent && (
                    <span className="text-orange-400 font-medium animate-pulse">
                      Current Goal
                    </span>
                  )}
                  
                  {isUpcoming && (
                    <span className="text-slate-500">
                      {milestone.days - currentStreak} day{(milestone.days - currentStreak) !== 1 ? 's' : ''} to go
                    </span>
                  )}
                </div>
                
                {/* Progress indicator for current milestone */}
                {isCurrent && currentStreak > 0 && (
                  <div className="mt-2 w-full bg-slate-700 rounded-full h-1.5">
                    <div 
                      className="bg-gradient-to-r from-orange-500 to-red-500 h-1.5 rounded-full transition-all duration-500"
                      style={{ width: `${(currentStreak / milestone.days) * 100}%` }}
                    />
                  </div>
                )}
              </div>
              
              {/* Status icon */}
              <div className="text-xl">
                {isCompleted ? '✅' : isCurrent ? '🎯' : isUpcoming ? '⏳' : '✅'}
              </div>
            </div>
          )
        })}
      </div>
      
      {/* Current streak summary */}
      <div className="mt-8 pt-6 border-t border-slate-700">
        <div className="text-center">
          <div className="text-3xl font-bold text-orange-400 mb-1">
            {currentStreak}
          </div>
          <div className="text-sm text-slate-400 uppercase tracking-wide">
            Current Streak
          </div>
          {currentStreak > 0 && (
            <div className="text-xs text-slate-500 mt-2">
              Keep it up! You're building great habits 🔥
            </div>
          )}
        </div>
      </div>
    </div>
  )
}