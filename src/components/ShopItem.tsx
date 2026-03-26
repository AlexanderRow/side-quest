'use client'

import { useState } from 'react'
import { Coins, Check, Star, Loader2 } from 'lucide-react'

interface ShopItemProps {
  item: {
    id: number
    name: string
    description: string
    category: string
    price: number
    icon: string
    preview_data: string
  }
  userCoins: number
  owned: boolean
  equipped: boolean
  purchaseId?: number
  onBuy: (itemId: number) => Promise<void>
  onEquip: (purchaseId: number, active: boolean) => Promise<void>
}

export default function ShopItem({ item, userCoins, owned, equipped, purchaseId, onBuy, onEquip }: ShopItemProps) {
  const [loading, setLoading] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const canAfford = userCoins >= item.price

  const categoryColors: Record<string, string> = {
    theme: 'bg-purple-500/20 text-purple-400',
    avatar: 'bg-blue-500/20 text-blue-400',
    powerup: 'bg-yellow-500/20 text-yellow-400',
    template: 'bg-emerald-500/20 text-emerald-400',
  }

  const handleBuy = async () => {
    setLoading(true)
    try {
      await onBuy(item.id)
    } finally {
      setLoading(false)
      setShowConfirm(false)
    }
  }

  const handleEquip = async () => {
    if (!purchaseId) return
    setLoading(true)
    try {
      await onEquip(purchaseId, !equipped)
    } finally {
      setLoading(false)
    }
  }

  const previewData = (() => {
    try { return JSON.parse(item.preview_data || '{}') } catch { return {} }
  })()

  return (
    <div className={`glass-card relative overflow-hidden ${!canAfford && !owned ? 'opacity-60' : ''}`}>
      {/* Theme preview gradient */}
      {item.category === 'theme' && previewData.from && (
        <div
          className="absolute inset-0 opacity-20"
          style={{ background: `linear-gradient(135deg, ${previewData.from}, ${previewData.to})` }}
        />
      )}

      <div className="relative z-10 p-4">
        <div className="flex items-start space-x-3 mb-3">
          <div className="text-3xl flex-shrink-0">{item.icon}</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-semibold text-white text-sm truncate">{item.name}</h3>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${categoryColors[item.category] || ''}`}>
                {item.category}
              </span>
            </div>
            <p className="text-xs text-slate-400 line-clamp-2">{item.description}</p>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-1">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="text-sm font-bold text-amber-400">{item.price}</span>
          </div>

          {owned ? (
            equipped ? (
              <button
                onClick={handleEquip}
                disabled={loading}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center space-x-1"
              >
                <Star className="w-3 h-3" />
                <span>Equipped</span>
              </button>
            ) : (
              <div className="flex items-center space-x-2">
                {item.category !== 'powerup' && (
                  <button
                    onClick={handleEquip}
                    disabled={loading}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
                  >
                    Equip
                  </button>
                )}
                <span className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/20 text-emerald-400 flex items-center space-x-1">
                  <Check className="w-3 h-3" />
                  <span>Owned</span>
                </span>
              </div>
            )
          ) : showConfirm ? (
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowConfirm(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-700 text-slate-300 hover:bg-slate-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleBuy}
                disabled={loading}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white transition-colors flex items-center space-x-1"
              >
                {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                <span>Confirm</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowConfirm(true)}
              disabled={!canAfford}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
                canAfford
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white active:scale-95'
                  : 'bg-slate-700 text-slate-500 cursor-not-allowed'
              }`}
            >
              {canAfford ? 'Buy' : `Need ${item.price - userCoins} more`}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
