import { NextResponse } from 'next/server'
import { database } from '@/lib/database'

export async function GET() {
  try {
    const db = database()
    const items = db.prepare('SELECT * FROM shop_items WHERE available = 1 ORDER BY category, price').all()
    return NextResponse.json({ items })
  } catch (error) {
    console.error('Error fetching shop items:', error)
    return NextResponse.json({ error: 'Failed to fetch shop items' }, { status: 500 })
  }
}
