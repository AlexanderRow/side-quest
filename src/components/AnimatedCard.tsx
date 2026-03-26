'use client'

import { ReactNode, HTMLAttributes } from 'react'

interface AnimatedCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  variant?: 'default' | 'hover' | 'press' | 'glow'
  glowColor?: 'gold' | 'emerald' | 'indigo' | 'purple' | 'red'
  size?: 'sm' | 'md' | 'lg'
  glassMorphism?: boolean
  className?: string
}

export default function AnimatedCard({
  children,
  variant = 'default',
  glowColor = 'indigo',
  size = 'md',
  glassMorphism = true,
  className = '',
  onClick,
  ...props
}: AnimatedCardProps) {
  const baseClasses = `
    rounded-xl border transition-all duration-200 ease-out
    ${glassMorphism ? 'glass-card' : 'bg-slate-800 border-slate-700'}
    ${getVariantClasses(variant)}
    ${getSizeClasses(size)}
    ${getGlowClasses(glowColor)}
    ${onClick ? 'cursor-pointer' : ''}
    ${className}
  `

  return (
    <div
      className={baseClasses}
      onClick={onClick}
      {...props}
    >
      {/* Background decoration for glassmorphism effect */}
      {glassMorphism && (
        <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />
      )}
      
      {/* Content */}
      <div className="relative z-10">
        {children}
      </div>
      
      {/* Shine effect for glow variants */}
      {variant === 'glow' && (
        <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 animate-shine pointer-events-none" />
      )}
    </div>
  )
}

function getVariantClasses(variant: string): string {
  switch (variant) {
    case 'hover':
      return 'hover:scale-[1.02] hover:shadow-lg hover:bg-white/10 active:scale-[0.98]'
    case 'press':
      return 'active:scale-[0.98] hover:bg-white/5'
    case 'glow':
      return 'group hover:shadow-xl hover:scale-[1.01] active:scale-[0.99] overflow-hidden'
    default:
      return 'hover:bg-white/5'
  }
}

function getSizeClasses(size: string): string {
  switch (size) {
    case 'sm':
      return 'p-3'
    case 'lg':
      return 'p-6'
    default:
      return 'p-4'
  }
}

function getGlowClasses(color: string): string {
  switch (color) {
    case 'gold':
      return 'shadow-amber-500/20 hover:shadow-amber-500/30'
    case 'emerald':
      return 'shadow-emerald-500/20 hover:shadow-emerald-500/30'
    case 'purple':
      return 'shadow-purple-500/20 hover:shadow-purple-500/30'
    case 'red':
      return 'shadow-red-500/20 hover:shadow-red-500/30'
    case 'indigo':
    default:
      return 'shadow-indigo-500/20 hover:shadow-indigo-500/30'
  }
}