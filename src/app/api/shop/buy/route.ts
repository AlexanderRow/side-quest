import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'

export async function POST(request: NextRequest) {
  try {
    const { itemId } = await request.json()
    const userId = 1
    const db = database()

    const item = db.prepare('SELECT * FROM shop_items WHERE id = ? AND available = 1').get(itemId) as any
    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    const user = db.prepare('SELECT coins, streak_shields FROM users WHERE id = ?').get(userId) as any
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Check if already owned (for non-powerup items)
    if (item.category !== 'powerup') {
      const existing = db.prepare('SELECT id FROM user_purchases WHERE user_id = ? AND item_id = ?').get(userId, itemId) as any
      if (existing) {
        return NextResponse.json({ error: 'Already owned' }, { status: 400 })
      }
    }

    if (user.coins < item.price) {
      return NextResponse.json({ error: 'Insufficient coins', needed: item.price - user.coins }, { status: 400 })
    }

    // For streak shields, check max 3
    if (item.category === 'powerup') {
      const previewData = JSON.parse(item.preview_data || '{}')
      if (previewData.type === 'streak_shield') {
        if (user.streak_shields >= 3) {
          return NextResponse.json({ error: 'Maximum streak shields (3) already stored' }, { status: 400 })
        }
      }
    }

    const transaction = db.transaction(() => {
      // Deduct coins
      db.prepare('UPDATE users SET coins = coins - ? WHERE id = ?').run(item.price, userId)

      // Handle powerup effects
      if (item.category === 'powerup') {
        const previewData = JSON.parse(item.preview_data || '{}')
        if (previewData.type === 'streak_shield') {
          db.prepare('UPDATE users SET streak_shields = MIN(streak_shields + 1, 3) WHERE id = ?').run(userId)
        } else if (previewData.type === 'heart_refill') {
          db.prepare('UPDATE users SET total_xp = total_xp + ? WHERE id = ?').run(previewData.xp || 50, userId)
        }
        // Record purchase but don't track as "owned" item
        db.prepare('INSERT OR IGNORE INTO user_purchases (user_id, item_id) VALUES (?, ?)').run(userId, itemId)
      } else {
        // Record purchase for themes/avatars/templates
        db.prepare('INSERT INTO user_purchases (user_id, item_id) VALUES (?, ?)').run(userId, itemId)
      }
    })

    transaction()

    const updatedUser = db.prepare('SELECT coins, streak_shields FROM users WHERE id = ?').get(userId) as any
    return NextResponse.json({ success: true, coins: updatedUser.coins, streak_shields: updatedUser.streak_shields })
  } catch (error) {
    console.error('Error purchasing item:', error)
    return NextResponse.json({ error: 'Failed to purchase item' }, { status: 500 })
  }
}
