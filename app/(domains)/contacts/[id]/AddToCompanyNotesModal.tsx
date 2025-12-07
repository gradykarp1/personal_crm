'use client'

import { useState, useEffect } from 'react'
import { getCompanies } from '@/lib/domains/companies/actions'
import { updateCompany } from '@/lib/domains/companies/actions'
import { useRouter } from 'next/navigation'

interface Company {
  id: string
  name: string
}

interface AddToCompanyNotesModalProps {
  selectedText: string
  isOpen: boolean
  onClose: () => void
}

export default function AddToCompanyNotesModal({
  selectedText,
  isOpen,
  onClose,
}: AddToCompanyNotesModalProps) {
  const router = useRouter()
  const [companies, setCompanies] = useState<Company[]>([])
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      loadCompanies()
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) {
      setSelectedCompanyId('')
      setSearchQuery('')
      setError(null)
    }
  }, [isOpen])

  const loadCompanies = async () => {
    const result = await getCompanies()
    if (result.success && result.data) {
      setCompanies(result.data)
    }
  }

  const filteredCompanies = companies.filter((company) =>
    company.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleSave = async () => {
    if (!selectedCompanyId) {
      setError('Please select a company')
      return
    }

    setIsSaving(true)
    setError(null)

    try {
      // Get the current company to append to existing notes
      const { getCompany } = await import('@/lib/domains/companies/actions')
      const companyResult = await getCompany(selectedCompanyId)
      if (!companyResult.success || !companyResult.data) {
        setError('Failed to load company data')
        return
      }

      const company = companyResult.data
      // Append the selected text to existing notes
      const existingNotes = company.notes || ''
      const separator = existingNotes ? '\n\n' : ''
      const timestamp = new Date().toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
      const newNotes = `${existingNotes}${separator}[${timestamp}] ${selectedText}`

      const result = await updateCompany(selectedCompanyId, {
        notes: newNotes,
      })

      if (result.success) {
        router.refresh()
        onClose()
      } else {
        setError(result.error || 'Failed to add notes')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setIsSaving(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        />

        {/* Modal */}
        <div className="relative bg-white dark:bg-zinc-900 rounded-lg shadow-xl max-w-lg w-full p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-black dark:text-zinc-50">
              Add to Company Notes
            </h2>
            <button
              onClick={onClose}
              className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <div className="space-y-4">
            {/* Selected Text Preview */}
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Selected Text
              </label>
              <div className="bg-zinc-50 dark:bg-zinc-800 rounded-lg p-3 border border-zinc-200 dark:border-zinc-700">
                <p className="text-sm text-black dark:text-zinc-50 whitespace-pre-wrap">
                  {selectedText}
                </p>
              </div>
            </div>

            {/* Company Selection */}
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Select Company <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search for a company..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                {searchQuery && filteredCompanies.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                    {filteredCompanies.map((company) => (
                      <button
                        key={company.id}
                        type="button"
                        onClick={() => {
                          setSelectedCompanyId(company.id)
                          setSearchQuery(company.name)
                        }}
                        className={`w-full text-left px-4 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-700 ${
                          selectedCompanyId === company.id
                            ? 'bg-blue-50 dark:bg-blue-900'
                            : ''
                        }`}
                      >
                        <div className="text-black dark:text-zinc-50">{company.name}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {selectedCompanyId && (
                <div className="mt-2 bg-blue-50 dark:bg-blue-900 rounded-lg p-3">
                  <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                    Selected: {companies.find((c) => c.id === selectedCompanyId)?.name}
                  </p>
                </div>
              )}
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-800 rounded-lg p-4">
                <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <button
                onClick={onClose}
                disabled={isSaving}
                className="px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving || !selectedCompanyId}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving ? 'Adding...' : 'Add to Notes'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

