'use client'

import { useState, useEffect } from 'react'
import { mergeCompanies, updateCompany } from '@/lib/domains/companies/actions'
import { useRouter } from 'next/navigation'

interface Company {
  id: string
  name: string
}

interface MergeCompanyModalProps {
  sourceCompany: {
    id: string
    name: string
  }
  allCompanies: Company[]
  isOpen: boolean
  onClose: () => void
}

export default function MergeCompanyModal({
  sourceCompany,
  allCompanies,
  isOpen,
  onClose,
}: MergeCompanyModalProps) {
  const router = useRouter()
  const [targetCompanyId, setTargetCompanyId] = useState<string>('')
  const [preferredName, setPreferredName] = useState<string>('')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [isMerging, setIsMerging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Filter companies based on search query, excluding the source company
  const filteredCompanies = allCompanies.filter(
    (company) =>
      company.id !== sourceCompany.id &&
      company.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // Set preferred name when target changes
  useEffect(() => {
    if (targetCompanyId) {
      const target = allCompanies.find((c) => c.id === targetCompanyId)
      if (target) {
        setPreferredName(target.name)
      }
    }
  }, [targetCompanyId, allCompanies])

  // Reset form when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setTargetCompanyId('')
      setPreferredName('')
      setSearchQuery('')
      setError(null)
    }
  }, [isOpen])

  const handleMerge = async () => {
    if (!targetCompanyId) {
      setError('Please select a company to merge with')
      return
    }

    if (!preferredName.trim()) {
      setError('Please enter a preferred name for the merged company')
      return
    }

    setIsMerging(true)
    setError(null)

    try {
      // Determine which is target and which is source based on preferred name
      const targetCompany = allCompanies.find((c) => c.id === targetCompanyId)
      const sourceCompanyObj = allCompanies.find((c) => c.id === sourceCompany.id)

      if (!targetCompany || !sourceCompanyObj) {
        setError('Company not found')
        return
      }

      // Determine which company to keep based on preferred name
      let finalTargetId: string
      let finalSourceId: string

      if (preferredName.trim() === sourceCompany.name.trim()) {
        // Preferred name matches source - keep source, merge target into it
        finalTargetId = sourceCompany.id
        finalSourceId = targetCompanyId
      } else {
        // Preferred name matches target or is different - keep target, merge source into it
        finalTargetId = targetCompanyId
        finalSourceId = sourceCompany.id
      }

      // Perform the merge
      const result = await mergeCompanies(finalTargetId, finalSourceId)

      if (result.success) {
        // Update the target company's name if preferred name is different from current name
        const currentTargetName = result.data?.target.name || ''
        if (preferredName.trim() && preferredName.trim() !== currentTargetName) {
          const updateResult = await updateCompany(finalTargetId, { name: preferredName.trim() })
          if (!updateResult.success) {
            console.warn('Merge succeeded but name update failed:', updateResult.error)
          }
        }

        router.refresh()
        onClose()
      } else {
        setError(result.error || 'Failed to merge companies')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setIsMerging(false)
    }
  }

  if (!isOpen) return null

  const targetCompany = allCompanies.find((c) => c.id === targetCompanyId)

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        />

        {/* Modal */}
        <div className="relative bg-white dark:bg-zinc-900 rounded-lg shadow-xl max-w-2xl w-full p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-black dark:text-zinc-50">
              Merge Companies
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

          <div className="space-y-6">
            {/* Source Company Info */}
            <div className="bg-zinc-50 dark:bg-zinc-800 rounded-lg p-4">
              <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Merging from:
              </p>
              <p className="text-lg font-semibold text-black dark:text-zinc-50">
                {sourceCompany.name}
              </p>
            </div>

            {/* Target Company Selection */}
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Merge into company:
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
                        onClick={() => {
                          setTargetCompanyId(company.id)
                          setSearchQuery(company.name)
                        }}
                        className={`w-full text-left px-4 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-700 ${
                          targetCompanyId === company.id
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
              {targetCompany && (
                <div className="mt-2 bg-blue-50 dark:bg-blue-900 rounded-lg p-3">
                  <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                    Selected: {targetCompany.name}
                  </p>
                </div>
              )}
            </div>

            {/* Preferred Name */}
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Preferred name for merged company:
              </label>
              <input
                type="text"
                value={preferredName}
                onChange={(e) => setPreferredName(e.target.value)}
                placeholder="Enter preferred name..."
                className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                This will be the name of the merged company
              </p>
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
                disabled={isMerging}
                className="px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleMerge}
                disabled={isMerging || !targetCompanyId || !preferredName.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isMerging ? 'Merging...' : 'Merge Companies'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

