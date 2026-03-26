'use client'

import { useState, useEffect, useCallback } from 'react'
import { Coins, Store, Sparkles, Shield, Zap, BookTemplate } from 'lucide-react'
import ShopItem from '@/components/ShopItem'

interface ShopItemData {
  id: number
  name: string
  description: string
  category: string
  price: number
  icon: string
  preview_data: string
}

interface OwnedItem {
  id: number
  item_id: number
  active: number
  category: string
}

const CATEGORIES = [
  { key: 'all', label: 'All', icon: Store },
  { key: 'theme', label: 'Themes', icon: Sparkles },
  { key: 'avatar', label: 'Avatars', icon: Sparkles },
  { key: 'powerup', label: 'Power-ups', icon: Zap },
  { key: 'template', label: 'Templates', icon: BookTemplate },
]

export default function ShopPage() {
  const [items, setItems] = useState<ShopItemData[]>([])
  const [owned, setOwned] = useState<OwnedItem[]>([])
  const [userCoins, setUserCoins] = useState(0)
  const [streakShields, setStreakShields] = useState(0)
  const [activeCategory, setActiveCategory] = useState('all')
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async () => {
    try {
      const [shopRes, ownedRes, statsRes] = await Promise.all([
        fetch('/api/shop'),
        fetch('/api/shop/owned'),
        fetch('/api/user/stats'),
      ])
      const shopData = await shopRes.json()
      const ownedData = await ownedRes.json()
      const statsData = await statsRes.json()

      setItems(shopData.items || [])
      setOwned(ownedData.owned || [])
      setUserCoins(statsData.user?.coins || 0)
      setStreakShields(statsData.user?.streak_shields || 0)
    } catch (error) {
      console.error('Failed to load shop data:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  const handleBuy = async (itemId: number) => {
    const res = await fetch('/api/shop/buy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId }),
    })
    const data = await res.json()
    if (!res.ok) {
      alert(data.error || 'Purchase failed')
      return
    }
    setUserCoins(data.coins)
    setStreakShields(data.streak_shields)
    await fetchData()
  }

  const handleEquip = async (purchaseId: number, active: boolean) => {
    const res = await fetch('/api/shop/equip', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ purchaseId, active }),
    })
    if (!res.ok) {
      alert('Failed to equip item')
      return
    }
    await fetchData()
  }

  const filteredItems = activeCategory === 'all'
    ? items
    : items.filter(i => i.category === activeCategory)

  if (loading) {
    return (
      <div className="min-h-screen p-4">
        <div className="space-y-4">
          <div className="h-8 w-48 bg-slate-700 rounded animate-pulse" />
          <div className="grid grid-cols-3 gap-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-20 bg-slate-700/50 rounded-xl animate-pulse" />
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-32 bg-slate-700/50 rounded-xl animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-4 pb-24">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-2xl font-bold text-white flex items-center space-x-2">
            <Store className="w-7 h-7 text-indigo-400" />
            <span>Coin Shop</span>
          </h1>
          <div className="flex items-center space-x-2 glass px-3 py-1.5 rounded-full">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="text-amber-400 font-bold">{userCoins.toLocaleString()}</span>
          </div>
        </div>
        <p className="text-sm text-slate-400">Spend your hard-earned coins on upgrades and cosmetics</p>

        {/* Streak shields counter */}
        <div className="mt-3 flex items-center space-x-2 text-sm">
          <Shield className="w-4 h-4 text-blue-400" />
          <span className="text-slate-400">Streak Shields: <span className="text-blue-400 font-bold">{streakShields}/3</span></span>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex space-x-2 mb-6 overflow-x-auto hide-scrollbar pb-1">
        {CATEGORIES.map(cat => (
          <button
            key={cat.key}
            onClick={() => setActiveCategory(cat.key)}
            className={`flex items-center space-x-1.5 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
              activeCategory === cat.key
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
            }`}
          >
            <cat.icon className="w-4 h-4" />
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredItems.map(item => {
          const ownedItem = owned.find((o: any) => o.item_id === item.id)
          return (
            <ShopItem
              key={item.id}
              item={item}
              userCoins={userCoins}
              owned={!!ownedItem}
              equipped={ownedItem?.active === 1}
              purchaseId={ownedItem?.id}
              onBuy={handleBuy}
              onEquip={handleEquip}
            />
          )
        })}
      </div>

      {filteredItems.length === 0 && (
        <div className="text-center py-12">
          <Store className="w-12 h-12 mx-auto mb-3 text-slate-600" />
          <p className="text-slate-400">No items in this category</p>
        </div>
      )}
    </div>
  )
}
