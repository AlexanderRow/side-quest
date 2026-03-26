import { NextResponse } from 'next/server'
import { database } from '@/lib/database'

export async function GET() {
  try {
    const userId = 1
    const db = database()
    const owned = db.prepare(`
      SELECT up.*, si.name, si.description, si.category, si.price, si.icon, si.preview_data
      FROM user_purchases up
      JOIN shop_items si ON up.item_id = si.id
      WHERE up.user_id = ?
      ORDER BY up.purchased_at DESC
    `).all(userId)
    return NextResponse.json({ owned })
  } catch (error) {
    console.error('Error fetching owned items:', error)
    return NextResponse.json({ error: 'Failed to fetch owned items' }, { status: 500 })
  }
}
