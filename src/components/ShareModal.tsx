'use client'

import { useState, useRef } from 'react'
import { X, Camera, Share2, Loader2, Check, Trophy } from 'lucide-react'

interface ShareModalProps {
  isOpen: boolean
  onClose: () => void
  questId: number
  questTitle: string
  xpReward: number
}

export default function ShareModal({ isOpen, onClose, questId, questTitle, xpReward }: ShareModalProps) {
  const [proofText, setProofText] = useState('')
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [proofPreview, setProofPreview] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isShared, setIsShared] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  if (!isOpen) return null

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setProofFile(file)
      const reader = new FileReader()
      reader.onloadend = () => setProofPreview(reader.result as string)
      reader.readAsDataURL(file)
    }
  }

  const handleShare = async () => {
    setIsSubmitting(true)
    try {
      let proofImagePath = null

      // Upload image first if exists
      if (proofFile) {
        const formData = new FormData()
        formData.append('file', proofFile)
        const uploadRes = await fetch(`/api/tasks/0/proof`, { method: 'POST', body: formData })
        if (uploadRes.ok) {
          const uploadData = await uploadRes.json()
          proofImagePath = uploadData.proof_url
        }
      }

      // Share to feed
      const res = await fetch('/api/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quest_id: questId,
          proof_text: proofText || null,
          proof_image_path: proofImagePath,
        })
      })

      if (res.ok) {
        setIsShared(true)
        setTimeout(() => {
          onClose()
          setIsShared(false)
          setProofText('')
          setProofFile(null)
          setProofPreview(null)
        }, 2000)
      }
    } catch (error) {
      console.error('Error sharing:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end lg:items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-forest-800 border border-forest-600 rounded-t-2xl lg:rounded-2xl p-6 animate-slide-up">
        {/* Handle (mobile) */}
        <div className="w-12 h-1 bg-forest-600 rounded-full mx-auto mb-4 lg:hidden" />

        <button onClick={onClose} className="absolute top-4 right-4 p-2 hover:bg-forest-700 rounded-lg transition-colors">
          <X className="w-5 h-5 text-slate-400" />
        </button>

        {isShared ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-emerald-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Shared!</h3>
            <p className="text-sm text-slate-400">Your quest is now on the feed</p>
          </div>
        ) : (
          <>
            <div className="text-center mb-6">
              <div className="w-14 h-14 rounded-full bg-amber-500/20 flex items-center justify-center mx-auto mb-3">
                <Trophy className="w-7 h-7 text-amber-400" />
              </div>
              <h3 className="text-lg font-bold text-white">Share to Feed</h3>
              <p className="text-sm text-slate-400 mt-1">{questTitle}</p>
              <p className="text-amber-400 text-sm font-medium mt-1">+{xpReward} XP earned</p>
            </div>

            {/* Proof text */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Add a note (optional)
              </label>
              <textarea
                value={proofText}
                onChange={(e) => setProofText(e.target.value)}
                placeholder="Share how it went..."
                className="w-full bg-forest-700/50 border border-forest-600 rounded-lg p-3 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 resize-none"
                rows={3}
              />
            </div>

            {/* Proof image */}
            <div className="mb-6">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              {proofPreview ? (
                <div className="relative rounded-xl overflow-hidden">
                  <img src={proofPreview} alt="Proof" className="w-full max-h-48 object-cover rounded-xl" />
                  <button
                    onClick={() => { setProofFile(null); setProofPreview(null); }}
                    className="absolute top-2 right-2 p-1 bg-black/50 rounded-full"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full p-3 border-2 border-dashed border-forest-600 rounded-xl hover:border-emerald-500/40 hover:bg-emerald-500/5 transition-all text-center"
                >
                  <Camera className="w-6 h-6 text-slate-500 mx-auto mb-1" />
                  <span className="text-xs text-slate-500">Add proof photo (optional)</span>
                </button>
              )}
            </div>

            <button
              onClick={handleShare}
              disabled={isSubmitting}
              className="w-full btn-primary py-3 font-semibold flex items-center justify-center space-x-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Sharing...</span>
                </>
              ) : (
                <>
                  <Share2 className="w-5 h-5" />
                  <span>Share to Feed</span>
                </>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
