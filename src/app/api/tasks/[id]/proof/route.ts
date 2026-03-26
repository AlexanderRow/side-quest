import { NextRequest, NextResponse } from 'next/server'
import { database } from '@/lib/database'
import { writeFileSync, mkdirSync, existsSync } from 'fs'
import { join } from 'path'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const taskId = parseInt(params.id)
    if (isNaN(taskId)) {
      return NextResponse.json({ error: 'Invalid task ID' }, { status: 400 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const sharedToFeed = formData.get('shared_to_feed') === 'true'

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'File type not supported' }, { status: 400 })
    }

    // Ensure uploads directory exists
    const uploadsDir = join(process.cwd(), 'public', 'uploads')
    if (!existsSync(uploadsDir)) {
      mkdirSync(uploadsDir, { recursive: true })
    }

    // Generate unique filename
    const ext = file.name.split('.').pop() || 'jpg'
    const filename = `proof_${taskId}_${Date.now()}.${ext}`
    const filepath = join(uploadsDir, filename)

    // Write file
    const bytes = await file.arrayBuffer()
    writeFileSync(filepath, Buffer.from(bytes))

    const proofUrl = `/uploads/${filename}`

    // Update task in database
    const db = database()
    db.prepare('UPDATE tasks SET proof_url = ?, shared_to_feed = ? WHERE id = ?')
      .run(proofUrl, sharedToFeed ? 1 : 0, taskId)

    return NextResponse.json({ success: true, proof_url: proofUrl })
  } catch (error) {
    console.error('Error uploading proof:', error)
    return NextResponse.json({ error: 'Failed to upload proof' }, { status: 500 })
  }
}
