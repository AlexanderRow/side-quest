import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'

export async function POST(request: NextRequest) {
  try {
    const { purchaseId, active } = await request.json()
    const userId = 1
    const db = database()

    const purchase = db.prepare(`
      SELECT up.*, si.category FROM user_purchases up
      JOIN shop_items si ON up.item_id = si.id
      WHERE up.id = ? AND up.user_id = ?
    `).get(purchaseId, userId) as any

    if (!purchase) {
      return NextResponse.json({ error: 'Purchase not found' }, { status: 404 })
    }

    const transaction = db.transaction(() => {
      if (active) {
        // Unequip other items in the same category
        db.prepare(`
          UPDATE user_purchases SET active = 0
          WHERE user_id = ? AND id != ? AND item_id IN (
            SELECT id FROM shop_items WHERE category = ?
          )
        `).run(userId, purchaseId, purchase.category)
      }

      // Toggle the requested item
      db.prepare('UPDATE user_purchases SET active = ? WHERE id = ?').run(active ? 1 : 0, purchaseId)
    })

    transaction()

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error equipping item:', error)
    return NextResponse.json({ error: 'Failed to equip item' }, { status: 500 })
  }
}
