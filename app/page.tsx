import Link from 'next/link'
import { getContacts } from '@/lib/domains/contacts/actions'
import { getCompanies } from '@/lib/domains/companies/actions'
import { getJobs } from '@/lib/domains/jobs/actions'
import { getApplications } from '@/lib/domains/applications/actions'
import { getInteractions } from '@/lib/domains/contacts/actions'
import InteractionsSection from './(domains)/interactions/InteractionsSection'

export default async function Home() {
  let contacts: any[] = []
  let companies: any[] = []
  let jobs: any[] = []
  let applications: any[] = []
  let interactions: any[] = []

  try {
    const [contactsResult, companiesResult, jobsResult, applicationsResult, interactionsResult] = await Promise.all([
      getContacts(),
      getCompanies(),
      getJobs(),
      getApplications(),
      getInteractions(),
    ])

    contacts = contactsResult.success ? contactsResult.data || [] : []
    companies = companiesResult.success ? companiesResult.data || [] : []
    jobs = jobsResult.success ? jobsResult.data || [] : []
    applications = applicationsResult.success ? applicationsResult.data || [] : []
    interactions = interactionsResult.success ? interactionsResult.data || [] : []
  } catch (error) {
    console.error('Error loading dashboard data:', error)
    // Continue with empty arrays
  }

  const stats = [
    { label: 'Contacts', count: contacts.length, href: '/contacts', color: 'bg-blue-500' },
    { label: 'Companies', count: companies.length, href: '/companies', color: 'bg-green-500' },
    { label: 'Jobs', count: jobs.length, href: '/jobs', color: 'bg-purple-500' },
    { label: 'Applications', count: applications.length, href: '/applications', color: 'bg-orange-500' },
  ]

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-black dark:text-zinc-50">Job Search Dashboard</h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            Manage your professional network, companies, jobs, and applications
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat) => (
            <Link
              key={stat.label}
              href={stat.href}
              className="block p-6 bg-white dark:bg-zinc-900 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-zinc-200 dark:border-zinc-800"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">{stat.label}</p>
                  <p className="mt-2 text-3xl font-bold text-black dark:text-zinc-50">{stat.count}</p>
                </div>
                <div className={`w-12 h-12 ${stat.color} rounded-lg flex items-center justify-center`}>
                  <span className="text-white text-xl font-bold">{stat.count}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-black dark:text-zinc-50">Recent Applications</h2>
              <Link
                href="/applications"
                className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
              >
                View all
              </Link>
            </div>
            {applications.length === 0 ? (
              <p className="text-zinc-500 dark:text-zinc-400">No applications yet</p>
            ) : (
              <ul className="space-y-3">
                {applications.slice(0, 5).map((app) => (
                  <li key={app.id} className="border-b border-zinc-200 dark:border-zinc-800 pb-3 last:border-0">
                    <Link
                      href={`/applications/${app.id}`}
                      className="block hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      <p className="font-medium text-black dark:text-zinc-50">{app.job.title}</p>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        {app.job.company.name} • {app.status}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-black dark:text-zinc-50">Recent Jobs</h2>
              <Link
                href="/jobs"
                className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
              >
                View all
              </Link>
            </div>
            {jobs.length === 0 ? (
              <p className="text-zinc-500 dark:text-zinc-400">No jobs tracked yet</p>
            ) : (
              <ul className="space-y-3">
                {jobs.slice(0, 5).map((job) => (
                  <li key={job.id} className="border-b border-zinc-200 dark:border-zinc-800 pb-3 last:border-0">
                    <Link
                      href={`/jobs/${job.id}`}
                      className="block hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      <p className="font-medium text-black dark:text-zinc-50">{job.title}</p>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        {job.company.name} • {job.status}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Recent Interactions */}
        <div className="mt-8">
          <h2 className="text-2xl font-semibold text-black dark:text-zinc-50 mb-6">
            Recent Interactions
          </h2>
          <InteractionsSection interactions={interactions} />
        </div>
      </div>
    </div>
  )
}
