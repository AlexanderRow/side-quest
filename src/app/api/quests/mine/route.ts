import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const filter = searchParams.get('filter') || 'active'
    const userId = 1 // TODO: Get from auth

    const db = database()
    
    let query = `
      SELECT 
        q.*,
        COUNT(t.id) as totalTasks,
        COUNT(CASE WHEN t.is_completed = 1 THEN 1 END) as completedTasks
      FROM quests q
      LEFT JOIN milestones m ON q.id = m.quest_id
      LEFT JOIN tasks t ON m.id = t.milestone_id
    `
    
    const params: any[] = []
    
    if (filter === 'active') {
      query += ` WHERE q.user_id = ? AND q.status = 'active'`
      params.push(userId)
    } else if (filter === 'completed') {
      query += ` WHERE q.user_id = ? AND q.status = 'completed'`
      params.push(userId)
    } else if (filter === 'cloned') {
      query += `
        JOIN quest_clones qc ON q.id = qc.cloned_quest_id
        WHERE qc.cloned_by_user_id = ?
      `
      params.push(userId)
    } else {
      return NextResponse.json({ error: 'Invalid filter' }, { status: 400 })
    }
    
    query += `
      GROUP BY q.id
      ORDER BY 
        CASE WHEN q.status = 'active' THEN 0 ELSE 1 END,
        q.created_at DESC
    `

    const quests = db.prepare(query).all(...params) as any[]

    const questsWithProgress = quests.map(quest => ({
      ...quest,
      progress: quest.totalTasks > 0 ? (quest.completedTasks / quest.totalTasks) * 100 : 0
    }))

    return NextResponse.json(questsWithProgress)
  } catch (error) {
    console.error('Error fetching my quests:', error)
    return NextResponse.json({ error: 'Failed to fetch quests' }, { status: 500 })
  }
}