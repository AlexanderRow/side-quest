'use client'

import { useRouter, useSearchParams } from 'next/navigation'

interface CategoryTabsProps {
  categories: string[]
  counts?: Record<string, number>
  activeCategory?: string
  className?: string
}

const categoryIcons: Record<string, string> = {
  'All': '🌟',
  'Health': '💪',
  'Learning': '📚',
  'Social': '👥',
  'Creative': '🎨',
  'Career': '💼'
}

const categoryColors: Record<string, string> = {
  'All': 'from-indigo-500 to-indigo-600',
  'Health': 'from-emerald-500 to-emerald-600',
  'Learning': 'from-blue-500 to-blue-600',
  'Social': 'from-purple-500 to-purple-600',
  'Creative': 'from-pink-500 to-pink-600',
  'Career': 'from-orange-500 to-orange-600'
}

export default function CategoryTabs({ 
  categories, 
  counts = {}, 
  activeCategory = 'All',
  className = ''
}: CategoryTabsProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const handleCategoryChange = (category: string) => {
    const params = new URLSearchParams(searchParams?.toString() ?? '')
    
    if (category === 'All') {
      params.delete('category')
    } else {
      params.set('category', category)
    }
    
    const queryString = params.toString()
    const url = queryString ? `?${queryString}` : ''
    
    router.push(`/quests${url}`)
  }

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Tab buttons */}
      <div className="flex space-x-2 overflow-x-auto hide-scrollbar pb-2">
        {categories.map(category => {
          const isActive = category === activeCategory
          const count = counts[category] || 0
          const icon = categoryIcons[category] || '📋'
          const color = categoryColors[category] || 'from-slate-500 to-slate-600'
          
          return (
            <button
              key={category}
              onClick={() => handleCategoryChange(category)}
              className={`
                flex items-center space-x-2 px-4 py-2 rounded-lg font-medium text-sm
                whitespace-nowrap min-w-fit transition-all duration-200
                ${isActive 
                  ? `bg-gradient-to-r ${color} text-white shadow-lg transform scale-105` 
                  : 'glass hover:bg-white/10 text-slate-300 hover:text-white active:scale-95'
                }
              `}
            >
              <span className="text-base">{icon}</span>
              <span>{category}</span>
              {count > 0 && (
                <span className={`
                  px-2 py-0.5 rounded-full text-xs font-bold
                  ${isActive 
                    ? 'bg-white/20 text-white' 
                    : 'bg-slate-700 text-slate-300'
                  }
                `}>
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Active category indicator */}
      <div className="flex items-center justify-between text-sm text-slate-400">
        <span>
          Showing <span className="text-slate-300 font-medium">{activeCategory}</span> quests
        </span>
        {counts[activeCategory] !== undefined && (
          <span className="font-medium">
            {counts[activeCategory]} quest{counts[activeCategory] !== 1 ? 's' : ''}
          </span>
        )}
      </div>
    </div>
  )
}