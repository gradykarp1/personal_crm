'use client'

import Link from 'next/link'
import { useState } from 'react'
import MergeCompanyModal from './MergeCompanyModal'

interface Company {
  id: string
  name: string
  industry?: string | null
  location?: string | null
  _count: {
    jobs: number
    companyRelations: number
  }
}

interface CompanyCardProps {
  company: Company
  allCompanies: Array<{ id: string; name: string }>
}

export default function CompanyCard({ company, allCompanies }: CompanyCardProps) {
  const [isMergeModalOpen, setIsMergeModalOpen] = useState(false)
  const [showMenu, setShowMenu] = useState(false)

  return (
    <>
      <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-6 hover:shadow-md transition-shadow relative group">
        {/* Menu Button */}
        <div className="absolute top-4 right-4">
          <button
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setShowMenu(!showMenu)
            }}
            className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 opacity-0 group-hover:opacity-100 transition-opacity"
            aria-label="Company options"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
              />
            </svg>
          </button>

          {/* Dropdown Menu */}
          {showMenu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowMenu(false)}
              />
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-zinc-800 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 z-20">
                <button
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setIsMergeModalOpen(true)
                    setShowMenu(false)
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded-t-lg"
                >
                  Merge Company
                </button>
              </div>
            </>
          )}
        </div>

        {/* Card Content */}
        <Link href={`/companies/${company.id}`} className="block">
          <h3 className="text-lg font-semibold text-black dark:text-zinc-50 mb-2 pr-8">
            {company.name}
          </h3>
          <div className="space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            {company.industry && <p>Industry: {company.industry}</p>}
            {company.location && <p>Location: {company.location}</p>}
            <p className="pt-2">
              {company._count.jobs} job{company._count.jobs !== 1 ? 's' : ''} •{' '}
              {company._count.companyRelations} contact{company._count.companyRelations !== 1 ? 's' : ''}
            </p>
          </div>
        </Link>
      </div>

      {/* Merge Modal */}
      <MergeCompanyModal
        sourceCompany={{ id: company.id, name: company.name }}
        allCompanies={allCompanies}
        isOpen={isMergeModalOpen}
        onClose={() => setIsMergeModalOpen(false)}
      />
    </>
  )
}

