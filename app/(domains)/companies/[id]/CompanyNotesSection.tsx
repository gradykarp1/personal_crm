'use client'

import { useState } from 'react'
import { updateCompany } from '@/lib/domains/companies/actions'
import { useRouter } from 'next/navigation'

interface CompanyNotesSectionProps {
  companyId: string
  initialNotes: string | null
}

export default function CompanyNotesSection({
  companyId,
  initialNotes,
}: CompanyNotesSectionProps) {
  const router = useRouter()
  const [isExpanded, setIsExpanded] = useState(false)
  const [notes, setNotes] = useState(initialNotes || '')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSave = async () => {
    setIsSaving(true)
    setError(null)

    try {
      const result = await updateCompany(companyId, {
        notes: notes.trim() || undefined,
      })

      if (result.success) {
        router.refresh()
        setIsExpanded(false)
      } else {
        setError(result.error || 'Failed to save notes')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    setNotes(initialNotes || '')
    setError(null)
    setIsExpanded(false)
  }

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
          Notes
        </h2>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="px-3 py-1.5 text-sm border border-zinc-300 dark:border-zinc-700 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          {isExpanded ? 'Collapse' : 'Edit'}
        </button>
      </div>

      {!isExpanded ? (
        // Collapsed view
        <div>
          {notes ? (
            <p className="text-sm text-black dark:text-zinc-50 whitespace-pre-wrap">
              {notes}
            </p>
          ) : (
            <p className="text-sm text-zinc-500 dark:text-zinc-400 italic">
              No notes yet. Click "Edit" to add notes.
            </p>
          )}
        </div>
      ) : (
        // Expanded view with textarea
        <div className="space-y-4">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={8}
            placeholder="Add notes about this company..."
            className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y"
          />
          {error && (
            <div className="bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-800 rounded-lg p-3">
              <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
            </div>
          )}
          <div className="flex justify-end gap-3">
            <button
              onClick={handleCancel}
              disabled={isSaving}
              className="px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

