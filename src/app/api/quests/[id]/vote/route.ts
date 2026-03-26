import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const questId = params.id
    const userId = 1 // TODO: Get from auth
    const { vote_type } = await request.json()

    if (!['up', 'down', 'none'].includes(vote_type)) {
      return NextResponse.json({ error: 'Invalid vote type' }, { status: 400 })
    }

    const db = database()

    // Check if quest exists and is public (can't vote on own quests)
    const quest = db.prepare(`
      SELECT id, user_id, upvotes, downvotes
      FROM quests 
      WHERE id = ? AND visibility = 'public'
    `).get(questId) as any

    if (!quest) {
      return NextResponse.json({ error: 'Quest not found or not public' }, { status: 404 })
    }

    if (quest.user_id === userId) {
      return NextResponse.json({ error: 'Cannot vote on your own quest' }, { status: 400 })
    }

    // Start transaction
    const transaction = db.transaction(() => {
      // Get current vote
      const currentVote = db.prepare(`
        SELECT vote_type FROM quest_votes 
        WHERE user_id = ? AND quest_id = ?
      `).get(userId, questId) as any

      let upvoteChange = 0
      let downvoteChange = 0

      // Remove existing vote if any
      if (currentVote) {
        if (currentVote.vote_type === 'up') {
          upvoteChange -= 1
        } else if (currentVote.vote_type === 'down') {
          downvoteChange -= 1
        }
        
        db.prepare(`
          DELETE FROM quest_votes WHERE user_id = ? AND quest_id = ?
        `).run(userId, questId)
      }

      // Add new vote if not 'none'
      if (vote_type !== 'none') {
        db.prepare(`
          INSERT INTO quest_votes (user_id, quest_id, vote_type)
          VALUES (?, ?, ?)
        `).run(userId, questId, vote_type)

        if (vote_type === 'up') {
          upvoteChange += 1
        } else if (vote_type === 'down') {
          downvoteChange += 1
        }
      }

      // Update quest vote counts
      const newUpvotes = Math.max(0, quest.upvotes + upvoteChange)
      const newDownvotes = Math.max(0, quest.downvotes + downvoteChange)

      db.prepare(`
        UPDATE quests 
        SET upvotes = ?, downvotes = ?
        WHERE id = ?
      `).run(newUpvotes, newDownvotes, questId)

      return {
        upvotes: newUpvotes,
        downvotes: newDownvotes,
        userVote: vote_type === 'none' ? null : vote_type
      }
    })

    const result = transaction()

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error voting on quest:', error)
    return NextResponse.json({ error: 'Failed to vote on quest' }, { status: 500 })
  }
}