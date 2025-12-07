'use client'

import { useState } from 'react'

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

interface CompanyFilterProps {
  companies: Company[]
  onFilteredCompaniesChange: (filtered: Company[]) => void
}

export default function CompanyFilter({
  companies,
  onFilteredCompaniesChange,
}: CompanyFilterProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const handleSearchChange = (query: string) => {
    setSearchQuery(query)

    if (!query.trim()) {
      onFilteredCompaniesChange(companies)
      return
    }

    // Filter companies where the search query matches anywhere in the company name (case-insensitive)
    const filtered = companies.filter((company) =>
      company.name.toLowerCase().includes(query.toLowerCase())
    )

    onFilteredCompaniesChange(filtered)
  }

  return (
    <div className="mb-6">
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <svg
            className="h-5 w-5 text-zinc-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search companies by name..."
          className="block w-full pl-10 pr-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 placeholder-zinc-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        {searchQuery && (
          <button
            onClick={() => handleSearchChange('')}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
          >
            <svg
              className="h-5 w-5"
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
        )}
      </div>
    </div>
  )
}

