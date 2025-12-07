'use client'

import { useState } from 'react'
import Link from 'next/link'
import ContactFilter from './ContactFilter'

interface Contact {
  id: string
  firstName: string
  lastName: string
  email?: string | null
  companyRelations: Array<{
    company: {
      id: string
      name: string
    }
  }>
  interactions: Array<{
    date: Date
  }>
}

interface ContactsListProps {
  contacts: Contact[]
}

export default function ContactsList({ contacts }: ContactsListProps) {
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>(contacts)

  if (contacts.length === 0) {
    return (
      <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-12 text-center">
        <p className="text-zinc-500 dark:text-zinc-400 mb-4">No contacts yet</p>
        <Link
          href="/contacts/new"
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          Add your first contact
        </Link>
      </div>
    )
  }

  return (
    <>
      <ContactFilter
        contacts={contacts}
        onFilteredContactsChange={setFilteredContacts}
      />

      {filteredContacts.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-12 text-center">
          <p className="text-zinc-500 dark:text-zinc-400 mb-2">
            No contacts found matching your search
          </p>
          <p className="text-sm text-zinc-400 dark:text-zinc-500">
            Try a different search term
          </p>
        </div>
      ) : (
        <>
          {filteredContacts.length < contacts.length && (
            <div className="mb-4 text-sm text-zinc-600 dark:text-zinc-400">
              Showing {filteredContacts.length} of {contacts.length} contacts
            </div>
          )}
          <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 overflow-hidden">
            <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
              <thead className="bg-zinc-50 dark:bg-zinc-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Companies
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Last Interaction
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-zinc-900 divide-y divide-zinc-200 dark:divide-zinc-800">
                {filteredContacts.map((contact) => (
                  <tr key={contact.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Link
                        href={`/contacts/${contact.id}`}
                        className="text-sm font-medium text-black dark:text-zinc-50 hover:text-blue-600 dark:hover:text-blue-400"
                      >
                        {contact.firstName} {contact.lastName}
                      </Link>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">
                      {contact.email || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">
                      {contact.companyRelations.length > 0
                        ? contact.companyRelations.map((rel) => rel.company.name).join(', ')
                        : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">
                      {contact.interactions.length > 0
                        ? new Date(contact.interactions[0].date).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })
                        : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  )
}

