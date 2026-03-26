'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import QuickAddModal from './QuickAddModal'

export default function FloatingActionButton({ className = '' }: { className?: string }) {
  const [showModal, setShowModal] = useState(false)

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className={`fab lg:hidden ${className}`}
        aria-label="Quick add quest"
      >
        <Plus className="w-6 h-6" />
        <div className="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-15" />
      </button>

      <QuickAddModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
      />
    </>
  )
}
