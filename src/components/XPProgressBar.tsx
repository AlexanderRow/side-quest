'use client'

import { useEffect, useState } from 'react'
import { getCurrentLevelProgress } from '@/lib/xp-system'

interface XPProgressBarProps {
  totalXp: number
  level: number
  animated?: boolean
  size?: 'sm' | 'md' | 'lg'
  showNumbers?: boolean
  className?: string
}

export default function XPProgressBar({ 
  totalXp, 
  level, 
  animated = true,
  size = 'md',
  showNumbers = true,
  className = ''
}: XPProgressBarProps) {
  const [displayProgress, setDisplayProgress] = useState(0)
  const [isClient, setIsClient] = useState(false)

  const progress = getCurrentLevelProgress(totalXp)
  
  useEffect(() => {
    setIsClient(true)
    if (animated) {
      const timer = setTimeout(() => {
        setDisplayProgress(progress.progressPercentage)
      }, 100)
      return () => clearTimeout(timer)
    } else {
      setDisplayProgress(progress.progressPercentage)
    }
  }, [progress.progressPercentage, animated])

  if (!isClient) {
    return (
      <div className={`space-y-2 ${className}`}>
        <div className="flex justify-between items-center">
          <span className="text-sm text-slate-400">Loading...</span>
          <span className="text-sm text-amber-400">-- / -- XP</span>
        </div>
        <div className={`progress-bar ${getSizeClasses(size).bar}`}>
          <div className="progress-fill w-0" />
        </div>
      </div>
    )
  }

  const sizeClasses = getSizeClasses(size)

  return (
    <div className={`space-y-2 ${className}`}>
      {showNumbers && (
        <div className="flex justify-between items-center">
          <span className={`text-slate-400 font-medium ${sizeClasses.text}`}>
            Level {level}
          </span>
          <span className={`text-amber-400 font-medium ${sizeClasses.text}`}>
            {progress.progressXp.toLocaleString()} / {(progress.nextLevelXp - progress.currentLevelXp).toLocaleString()} XP
          </span>
        </div>
      )}
      
      <div className={`progress-bar relative overflow-hidden ${sizeClasses.bar}`}>
        <div 
          className={`progress-fill glow-gold transition-all duration-1000 ease-out ${
            animated ? 'transform' : ''
          }`}
          style={{ 
            width: `${displayProgress}%`,
            background: 'linear-gradient(90deg, #f59e0b, #fbbf24, #f59e0b)',
            backgroundSize: '200% 100%',
            animation: displayProgress > 0 ? 'shimmer 2s infinite' : 'none'
          }}
        />
        
        {/* Subtle gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        
        {/* Progress markers */}
        {size !== 'sm' && (
          <div className="absolute inset-0 flex">
            {[25, 50, 75].map(marker => (
              <div
                key={marker}
                className="flex-1 border-r border-slate-600/30 last:border-r-0"
                style={{ width: '25%' }}
              />
            ))}
          </div>
        )}
      </div>
      
      {/* XP gain animation overlay */}
      <div className="relative">
        <div className="absolute top-0 left-1/2 transform -translate-x-1/2 pointer-events-none">
          <div className="xp-gain-text opacity-0" />
        </div>
      </div>
    </div>
  )
}

function getSizeClasses(size: 'sm' | 'md' | 'lg') {
  switch (size) {
    case 'sm':
      return {
        bar: 'h-1.5',
        text: 'text-xs'
      }
    case 'md':
      return {
        bar: 'h-2',
        text: 'text-sm'
      }
    case 'lg':
      return {
        bar: 'h-3',
        text: 'text-base'
      }
  }
}

// Add keyframe animations to global CSS
const shimmerKeyframes = `
  @keyframes shimmer {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
`

// Inject styles if not already present
if (typeof document !== 'undefined' && !document.querySelector('#xp-progress-styles')) {
  const style = document.createElement('style')
  style.id = 'xp-progress-styles'
  style.textContent = shimmerKeyframes
  document.head.appendChild(style)
}