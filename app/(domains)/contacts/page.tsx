import Link from 'next/link'
import { getContacts } from '@/lib/domains/contacts/actions'
import ContactsList from './ContactsList'

export default async function ContactsPage() {
  const result = await getContacts()
  const contacts = result.success ? result.data : []

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-black dark:text-zinc-50">Contacts</h1>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">
              Manage your professional network
            </p>
          </div>
          <Link
            href="/contacts/new"
            className="px-4 py-2 bg-black dark:bg-white text-white dark:text-black rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors"
          >
            Add Contact
          </Link>
        </div>

        <ContactsList contacts={contacts} />
      </div>
    </div>
  )
}

