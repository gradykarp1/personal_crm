'use client'

import { useState } from 'react'
import Link from 'next/link'
import CompanyCard from './CompanyCard'
import CompanyFilter from './CompanyFilter'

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

interface CompaniesListProps {
  companies: Company[]
}

export default function CompaniesList({ companies }: CompaniesListProps) {
  const [filteredCompanies, setFilteredCompanies] = useState<Company[]>(companies)

  if (companies.length === 0) {
    return (
      <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-12 text-center">
        <p className="text-zinc-500 dark:text-zinc-400 mb-4">No companies yet</p>
        <Link
          href="/companies/new"
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          Add your first company
        </Link>
      </div>
    )
  }

  return (
    <>
      <CompanyFilter
        companies={companies}
        onFilteredCompaniesChange={setFilteredCompanies}
      />

      {filteredCompanies.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-12 text-center">
          <p className="text-zinc-500 dark:text-zinc-400 mb-2">
            No companies found matching your search
          </p>
          <p className="text-sm text-zinc-400 dark:text-zinc-500">
            Try a different search term
          </p>
        </div>
      ) : (
        <>
          {filteredCompanies.length < companies.length && (
            <div className="mb-4 text-sm text-zinc-600 dark:text-zinc-400">
              Showing {filteredCompanies.length} of {companies.length} companies
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCompanies.map((company) => (
              <CompanyCard
                key={company.id}
                company={company}
                allCompanies={companies.map((c) => ({ id: c.id, name: c.name }))}
              />
            ))}
          </div>
        </>
      )}
    </>
  )
}

