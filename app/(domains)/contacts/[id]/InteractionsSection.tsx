'use client'

import { useState, useRef, useEffect, useMemo } from 'react'
import AddInteractionModal from '../AddInteractionModal'
import AddToCompanyNotesModal from './AddToCompanyNotesModal'
import InteractionGroup from '../../interactions/InteractionGroup'

interface Interaction {
  id: string
  method: string
  interactionType: string
  type?: string | null
  date: Date
  notes?: string | null
  location?: string | null
  company?: {
    id: string
    name: string
  } | null
  job?: {
    id: string
    title: string
    company: {
      id: string
      name: string
    }
  } | null
}

interface InteractionsSectionProps {
  contactId: string
  interactions: Interaction[]
}

const methodLabels: Record<string, string> = {
  phone: 'Phone',
  slack: 'Slack',
  email: 'Email',
  sms: 'SMS',
  in_person: 'In Person',
  linkedin_message: 'LinkedIn Message',
  other: 'Other',
}

const interactionTypeLabels: Record<string, string> = {
  networking: 'Networking',
  recruiter_screen: 'Recruiter Screen',
  hiring_manager_screen: 'Hiring Manager Screen',
  interview: 'Interview',
  other: 'Other',
}

export default function InteractionsSection({
  contactId,
  interactions,
}: InteractionsSectionProps) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isCompanyNotesModalOpen, setIsCompanyNotesModalOpen] = useState(false)
  const [selectedText, setSelectedText] = useState('')
  const [contextMenuPosition, setContextMenuPosition] = useState<{ x: number; y: number } | null>(null)
  const contextMenuRef = useRef<HTMLDivElement>(null)

  // Close context menu when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(event.target as Node)) {
        setContextMenuPosition(null)
      }
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setContextMenuPosition(null)
      }
    }

    if (contextMenuPosition) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleEscape)
      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
        document.removeEventListener('keydown', handleEscape)
      }
    }
  }, [contextMenuPosition])

  const handleContextMenu = (e: React.MouseEvent) => {
    const selection = window.getSelection()
    if (selection && selection.toString().trim()) {
      e.preventDefault()
      const selectedText = selection.toString().trim()
      if (selectedText) {
        setSelectedText(selectedText)
        // Position context menu near cursor, but ensure it stays on screen
        const x = Math.min(e.clientX, window.innerWidth - 220)
        const y = Math.min(e.clientY, window.innerHeight - 100)
        setContextMenuPosition({ x, y })
      }
    }
  }

  const handleAddToCompanyNotes = () => {
    setContextMenuPosition(null)
    setIsCompanyNotesModalOpen(true)
  }

  const handleCloseCompanyNotesModal = () => {
    setIsCompanyNotesModalOpen(false)
    setSelectedText('')
    // Clear selection
    window.getSelection()?.removeAllRanges()
  }

  // Group consecutive interactions with same method, type, and company
  const groupedInteractions = useMemo(() => {
    // Sort by date first
    const sorted = [...interactions].sort((a, b) => {
      const dateA = new Date(a.date as string).getTime()
      const dateB = new Date(b.date as string).getTime()
      return dateB - dateA
    })

    const groups: Interaction[][] = []
    let currentGroup: Interaction[] = []

    for (let i = 0; i < sorted.length; i++) {
      const interaction = sorted[i]
      const prevInteraction = i > 0 ? sorted[i - 1] : null

      // Check if this interaction should be grouped with the previous one
      const shouldGroup =
        prevInteraction &&
        interaction.method === prevInteraction.method &&
        interaction.interactionType === prevInteraction.interactionType &&
        (interaction.company?.id || null) === (prevInteraction.company?.id || null)

      if (shouldGroup && currentGroup.length > 0) {
        currentGroup.push(interaction)
      } else {
        if (currentGroup.length > 0) {
          groups.push(currentGroup)
        }
        currentGroup = [interaction]
      }
    }

    if (currentGroup.length > 0) {
      groups.push(currentGroup)
    }

    return groups
  }, [interactions])

  return (
    <>
      <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
            Interactions
          </h2>
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 bg-black dark:bg-white text-white dark:text-black rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors text-sm"
          >
            Add Interaction
          </button>
        </div>
        {interactions.length === 0 ? (
          <p className="text-zinc-500 dark:text-zinc-400">No interactions recorded yet</p>
        ) : (
          <div className="space-y-4">
            {groupedInteractions.map((group, groupIndex) => (
              <InteractionGroup
                key={`group-${groupIndex}`}
                interactions={group}
                showContact={false}
                onContextMenu={handleContextMenu}
              />
            ))}
          </div>
        )}
      </div>
      <AddInteractionModal
        contactId={contactId}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
      <AddToCompanyNotesModal
        selectedText={selectedText}
        isOpen={isCompanyNotesModalOpen}
        onClose={handleCloseCompanyNotesModal}
      />
      {/* Context Menu */}
      {contextMenuPosition && (
        <div
          ref={contextMenuRef}
          className="fixed z-50 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg shadow-lg py-1 min-w-[200px]"
          style={{
            left: `${contextMenuPosition.x}px`,
            top: `${contextMenuPosition.y}px`,
          }}
        >
          <button
            onClick={handleAddToCompanyNotes}
            className="w-full text-left px-4 py-2 text-sm text-black dark:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
          >
            Add to Company Notes
          </button>
        </div>
      )}
    </>
  )
}

