import Link from 'next/link'
import { getCompanies } from '@/lib/domains/companies/actions'
import CompanyCard from './CompanyCard'
import CompaniesList from './CompaniesList'

export default async function CompaniesPage() {
  const result = await getCompanies()
  const companies = result.success ? result.data : []

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-black dark:text-zinc-50">Companies</h1>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">
              Track companies you're interested in
            </p>
          </div>
          <Link
            href="/companies/new"
            className="px-4 py-2 bg-black dark:bg-white text-white dark:text-black rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors"
          >
            Add Company
          </Link>
        </div>

        <CompaniesList companies={companies} />
      </div>
    </div>
  )
}

