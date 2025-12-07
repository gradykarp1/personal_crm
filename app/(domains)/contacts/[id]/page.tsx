import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getContact } from '@/lib/domains/contacts/actions'
import InteractionsSection from './InteractionsSection'

export default async function ContactDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const result = await getContact(id)

  if (!result.success || !result.data) {
    notFound()
  }

  const contact = result.data

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6">
          <Link
            href="/contacts"
            className="text-sm text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-zinc-50 mb-4 inline-block"
          >
            ← Back to Contacts
          </Link>
          <div className="flex justify-between items-start mt-4">
            <div>
              <h1 className="text-3xl font-bold text-black dark:text-zinc-50">
                {contact.firstName} {contact.lastName}
              </h1>
              {contact.email && (
                <p className="mt-2 text-zinc-600 dark:text-zinc-400">{contact.email}</p>
              )}
            </div>
            <div className="flex gap-3">
              <Link
                href={`/contacts/${id}/edit`}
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
            {/* Contact Information */}
            <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-6">
              <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-4">
                Contact Information
              </h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                    First Name
                  </dt>
                  <dd className="mt-1 text-sm text-black dark:text-zinc-50">
                    {contact.firstName}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                    Last Name
                  </dt>
                  <dd className="mt-1 text-sm text-black dark:text-zinc-50">
                    {contact.lastName}
                  </dd>
                </div>
                {contact.email && (
                  <div>
                    <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                      Email
                    </dt>
                    <dd className="mt-1 text-sm text-black dark:text-zinc-50">
                      <a
                        href={`mailto:${contact.email}`}
                        className="text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        {contact.email}
                      </a>
                    </dd>
                  </div>
                )}
                {contact.phone && (
                  <div>
                    <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                      Phone
                    </dt>
                    <dd className="mt-1 text-sm text-black dark:text-zinc-50">
                      <a
                        href={`tel:${contact.phone}`}
                        className="text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        {contact.phone}
                      </a>
                    </dd>
                  </div>
                )}
                {contact.linkedInUrl && (
                  <div className="sm:col-span-2">
                    <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                      LinkedIn
                    </dt>
                    <dd className="mt-1 text-sm text-black dark:text-zinc-50">
                      <a
                        href={contact.linkedInUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        {contact.linkedInUrl}
                      </a>
                    </dd>
                  </div>
                )}
                {contact.notes && (
                  <div className="sm:col-span-2">
                    <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                      Notes
                    </dt>
                    <dd className="mt-1 text-sm text-black dark:text-zinc-50 whitespace-pre-wrap">
                      {contact.notes}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Interactions */}
            <InteractionsSection
              contactId={id}
              interactions={contact.interactions}
            />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Companies */}
            <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-6">
              <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-4">
                Companies
              </h2>
              {contact.companyRelations.length === 0 ? (
                <p className="text-zinc-500 dark:text-zinc-400">No companies associated</p>
              ) : (
                <div className="space-y-4">
                  {contact.companyRelations.map((relation) => (
                    <div
                      key={relation.id}
                      className="border-b border-zinc-200 dark:border-zinc-800 pb-4 last:border-0 last:pb-0"
                    >
                      <Link
                        href={`/companies/${relation.company.id}`}
                        className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        {relation.company.name}
                      </Link>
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
                    {new Date(contact.createdAt).toLocaleDateString('en-US', {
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
                    {new Date(contact.updatedAt).toLocaleDateString('en-US', {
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
                    {contact.version}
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

