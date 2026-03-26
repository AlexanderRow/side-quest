'use client'

import { useState } from 'react'
import { Share2 } from 'lucide-react'
import ShareModal from './ShareModal'

interface QuestShareButtonProps {
  questId: number
  questTitle: string
  xpReward: number
}

export default function QuestShareButton({ questId, questTitle, xpReward }: QuestShareButtonProps) {
  const [showModal, setShowModal] = useState(false)

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="w-full flex items-center justify-center space-x-2 py-3 rounded-xl bg-gradient-to-r from-emerald-500/20 to-lime-500/20 border border-emerald-500/30 hover:from-emerald-500/30 hover:to-lime-500/30 text-emerald-400 font-semibold transition-all"
      >
        <Share2 className="w-5 h-5" />
        <span>Share to Feed</span>
      </button>

      <ShareModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        questId={questId}
        questTitle={questTitle}
        xpReward={xpReward}
      />
    </>
  )
}
