'use client'

import { getLevelTitle, getLevelColor } from '@/lib/xp-system'
import { SparklesIcon, StarIcon } from '@heroicons/react/24/solid'

interface LevelBadgeProps {
  level: number
  size?: 'sm' | 'md' | 'lg' | 'xl'
  showTitle?: boolean
  animated?: boolean
  className?: string
  onClick?: () => void
}

export default function LevelBadge({
  level,
  size = 'md',
  showTitle = false,
  animated = true,
  className = '',
  onClick
}: LevelBadgeProps) {
  const title = getLevelTitle(level)
  const colorGradient = getLevelColor(level)
  const sizeClasses = getSizeClasses(size)
  const isClickable = !!onClick

  const badgeClasses = `
    inline-flex items-center justify-center
    bg-gradient-to-r ${colorGradient}
    text-slate-900 font-bold
    shadow-lg
    ${sizeClasses.container}
    ${animated ? 'glow-gold hover:scale-105 transition-all duration-200' : ''}
    ${isClickable ? 'cursor-pointer active:scale-95' : ''}
    ${className}
  `

  const content = (
    <div className={badgeClasses} onClick={onClick}>
      {/* Background decoration */}
      <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent rounded-full" />
      
      {/* Level number */}
      <div className="relative flex items-center space-x-1">
        {level >= 50 && (
          <SparklesIcon className={`${sizeClasses.icon} text-slate-800`} />
        )}
        <span className={sizeClasses.text}>
          {level}
        </span>
        {level >= 25 && level < 50 && (
          <StarIcon className={`${sizeClasses.icon} text-slate-800`} />
        )}
      </div>
      
      {/* Shine effect */}
      {animated && (
        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shine" />
      )}
    </div>
  )

  if (showTitle) {
    return (
      <div className="flex flex-col items-center space-y-2">
        {content}
        <div className="text-center">
          <div className={`font-semibold text-slate-200 ${sizeClasses.titleText}`}>
            Level {level}
          </div>
          <div className={`text-slate-400 ${sizeClasses.subtitleText}`}>
            {title}
          </div>
        </div>
      </div>
    )
  }

  return content
}

function getSizeClasses(size: 'sm' | 'md' | 'lg' | 'xl') {
  switch (size) {
    case 'sm':
      return {
        container: 'w-8 h-8 text-xs rounded-full relative',
        text: 'text-xs',
        icon: 'w-3 h-3',
        titleText: 'text-sm',
        subtitleText: 'text-xs'
      }
    case 'md':
      return {
        container: 'w-12 h-12 text-sm rounded-full relative',
        text: 'text-sm font-bold',
        icon: 'w-4 h-4',
        titleText: 'text-base',
        subtitleText: 'text-sm'
      }
    case 'lg':
      return {
        container: 'w-16 h-16 text-lg rounded-full relative',
        text: 'text-lg font-bold',
        icon: 'w-5 h-5',
        titleText: 'text-lg',
        subtitleText: 'text-base'
      }
    case 'xl':
      return {
        container: 'w-24 h-24 text-2xl rounded-full relative',
        text: 'text-2xl font-bold',
        icon: 'w-6 h-6',
        titleText: 'text-xl',
        subtitleText: 'text-lg'
      }
  }
}

// Add shine animation styles
const shineKeyframes = `
  @keyframes shine {
    0% { transform: translateX(-100%) skewX(-25deg); }
    100% { transform: translateX(200%) skewX(-25deg); }
  }
  
  .animate-shine {
    animation: shine 3s infinite;
  }
`

// Inject styles if not already present
if (typeof document !== 'undefined' && !document.querySelector('#level-badge-styles')) {
  const style = document.createElement('style')
  style.id = 'level-badge-styles'
  style.textContent = shineKeyframes
  document.head.appendChild(style)
}