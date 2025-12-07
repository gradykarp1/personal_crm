import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getCompany } from '@/lib/domains/companies/actions'
import CompanyNotesSection from './CompanyNotesSection'

export default async function CompanyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const result = await getCompany(id)

  if (!result.success || !result.data) {
    notFound()
  }

  const company = result.data

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6">
          <Link
            href="/companies"
            className="text-sm text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-zinc-50 mb-4 inline-block"
          >
            ← Back to Companies
          </Link>
          <div className="flex justify-between items-start mt-4">
            <div>
              <h1 className="text-3xl font-bold text-black dark:text-zinc-50">
                {company.name}
              </h1>
              {company.industry && (
                <p className="mt-2 text-zinc-600 dark:text-zinc-400">{company.industry}</p>
              )}
            </div>
            <div className="flex gap-3">
              <Link
                href={`/companies/${id}/edit`}
                className="px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                Edit
              </Link>
              <button className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">
                Delete
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Company Information */}
            <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-6">
              <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-4">
                Company Information
              </h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                    Name
                  </dt>
                  <dd className="mt-1 text-sm text-black dark:text-zinc-50">
                    {company.name}
                  </dd>
                </div>
                {company.industry && (
                  <div>
                    <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                      Industry
                    </dt>
                    <dd className="mt-1 text-sm text-black dark:text-zinc-50">
                      {company.industry}
                    </dd>
                  </div>
                )}
                {company.size && (
                  <div>
                    <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                      Size
                    </dt>
                    <dd className="mt-1 text-sm text-black dark:text-zinc-50">
                      {company.size}
                    </dd>
                  </div>
                )}
                {company.location && (
                  <div>
                    <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                      Location
                    </dt>
                    <dd className="mt-1 text-sm text-black dark:text-zinc-50">
                      {company.location}
                    </dd>
                  </div>
                )}
                {company.website && (
                  <div className="sm:col-span-2">
                    <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                      Website
                    </dt>
                    <dd className="mt-1 text-sm text-black dark:text-zinc-50">
                      <a
                        href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        {company.website}
                      </a>
                    </dd>
                  </div>
                )}
                {company.linkedInUrl && (
                  <div className="sm:col-span-2">
                    <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                      LinkedIn
                    </dt>
                    <dd className="mt-1 text-sm text-black dark:text-zinc-50">
                      <a
                        href={company.linkedInUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        {company.linkedInUrl}
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Notes Section */}
            <CompanyNotesSection companyId={id} initialNotes={company.notes} />

            {/* Jobs */}
            <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
                  Jobs ({company.jobs.length})
                </h2>
                <Link
                  href={`/jobs/new?companyId=${id}`}
                  className="px-4 py-2 bg-black dark:bg-white text-white dark:text-black rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors text-sm"
                >
                  Add Job
                </Link>
              </div>
              {company.jobs.length === 0 ? (
                <p className="text-zinc-500 dark:text-zinc-400">No jobs tracked for this company</p>
              ) : (
                <div className="space-y-4">
                  {company.jobs.map((job) => (
                    <Link
                      key={job.id}
                      href={`/jobs/${job.id}`}
                      className="block border border-zinc-200 dark:border-zinc-800 rounded-lg p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="font-medium text-black dark:text-zinc-50">
                            {job.title}
                          </h3>
                          <div className="mt-2 flex flex-wrap gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                            {job.location && <span>📍 {job.location}</span>}
                            {job.remote && <span>🌐 Remote</span>}
                            {job.salaryMin && job.salaryMax && (
                              <span>
                                💰 ${job.salaryMin.toLocaleString()} - ${job.salaryMax.toLocaleString()} {job.currency || 'USD'}
                              </span>
                            )}
                          </div>
                          {job.description && (
                            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2 line-clamp-2">
                              {job.description}
                            </p>
                          )}
                        </div>
                        <div className="ml-4">
                          <span
                            className={`px-2 py-1 text-xs font-medium rounded-full ${
                              job.status === 'open'
                                ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                                : job.status === 'closed'
                                ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
                                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200'
                            }`}
                          >
                            {job.status}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Contacts */}
            <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-6">
              <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-4">
                Contacts ({company.companyRelations.length})
              </h2>
              {company.companyRelations.length === 0 ? (
                <p className="text-zinc-500 dark:text-zinc-400">No contacts associated</p>
              ) : (
                <div className="space-y-4">
                  {company.companyRelations.map((relation) => (
                    <div
                      key={relation.id}
                      className="border-b border-zinc-200 dark:border-zinc-800 pb-4 last:border-0 last:pb-0"
                    >
                      <Link
                        href={`/contacts/${relation.contact.id}`}
                        className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        {relation.contact.firstName} {relation.contact.lastName}
                      </Link>
                      {relation.contact.email && (
                        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                          {relation.contact.email}
                        </p>
                      )}
                      {relation.title && (
                        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                          {relation.title}
                        </p>
                      )}
                      {relation.role && (
                        <p className="text-sm text-zinc-600 dark:text-zinc-400">
                          {relation.role}
                        </p>
                      )}
                      {relation.startDate && (
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                          {relation.endDate
                            ? `${new Date(relation.startDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} - ${new Date(relation.endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}`
                            : `Since ${new Date(relation.startDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}`}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Statistics */}
            <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-6">
              <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-4">
                Statistics
              </h2>
              <dl className="space-y-3">
                <div>
                  <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                    Total Jobs
                  </dt>
                  <dd className="mt-1 text-2xl font-bold text-black dark:text-zinc-50">
                    {company._count.jobs}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                    Total Contacts
                  </dt>
                  <dd className="mt-1 text-2xl font-bold text-black dark:text-zinc-50">
                    {company._count.companyRelations}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Metadata */}
            <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-6">
              <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-4">
                Details
              </h2>
              <dl className="space-y-3">
                <div>
                  <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                    Created
                  </dt>
                  <dd className="mt-1 text-sm text-black dark:text-zinc-50">
                    {new Date(company.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                    Last Updated
                  </dt>
                  <dd className="mt-1 text-sm text-black dark:text-zinc-50">
                    {new Date(company.updatedAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                    Version
                  </dt>
                  <dd className="mt-1 text-sm text-black dark:text-zinc-50">
                    {company.version}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

