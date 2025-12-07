'use client'

import { useState, useEffect } from 'react'
import { createContactInteractionsForContacts, getContacts } from '@/lib/domains/contacts/actions'
import { createContact } from '@/lib/domains/contacts/actions'
import { getCompanies } from '@/lib/domains/companies/actions'
import { getJobs, getJobsByCompany, createJob } from '@/lib/domains/jobs/actions'
import { useRouter } from 'next/navigation'

interface Company {
  id: string
  name: string
}

interface Job {
  id: string
  title: string
  company: {
    id: string
    name: string
  }
}

interface Contact {
  id: string
  firstName: string
  lastName: string
  email?: string | null
}

interface AddInteractionModalProps {
  contactId: string
  isOpen: boolean
  onClose: () => void
}

export default function AddInteractionModal({
  contactId,
  isOpen,
  onClose,
}: AddInteractionModalProps) {
  const router = useRouter()
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [method, setMethod] = useState<'phone' | 'slack' | 'email' | 'sms' | 'in_person' | 'linkedin_message' | 'other'>('email')
  const [interactionType, setInteractionType] = useState<'networking' | 'recruiter_screen' | 'hiring_manager_screen' | 'interview' | 'other'>('networking')
  const [notes, setNotes] = useState<string>('')
  const [companyId, setCompanyId] = useState<string>('')
  const [jobId, setJobId] = useState<string>('')
  const [newCompanyName, setNewCompanyName] = useState<string>('')
  const [newJobTitle, setNewJobTitle] = useState<string>('')
  const [newJobCompanyId, setNewJobCompanyId] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [companies, setCompanies] = useState<Company[]>([])
  const [jobs, setJobs] = useState<Job[]>([])
  const [contacts, setContacts] = useState<Contact[]>([])
  const [selectedContactIds, setSelectedContactIds] = useState<Set<string>>(new Set([contactId]))
  const [contactSearchQuery, setContactSearchQuery] = useState<string>('')
  const [companySearchQuery, setCompanySearchQuery] = useState<string>('')
  const [jobSearchQuery, setJobSearchQuery] = useState<string>('')
  const [showNewCompany, setShowNewCompany] = useState(false)
  const [showNewJob, setShowNewJob] = useState(false)
  const [showNewContact, setShowNewContact] = useState(false)
  const [newContactFirstName, setNewContactFirstName] = useState<string>('')
  const [newContactLastName, setNewContactLastName] = useState<string>('')
  const [newContactEmail, setNewContactEmail] = useState<string>('')

  // Load companies, jobs, and contacts
  useEffect(() => {
    if (isOpen) {
      loadCompanies()
      loadJobs()
      loadContacts()
      // Pre-select the initial contact
      setSelectedContactIds(new Set([contactId]))
    }
  }, [isOpen, contactId])

  // Load jobs when company changes
  useEffect(() => {
    if (companyId) {
      loadJobsByCompany(companyId)
    } else {
      loadJobs()
    }
  }, [companyId])

  const loadCompanies = async () => {
    const result = await getCompanies()
    if (result.success && result.data) {
      setCompanies(result.data)
    }
  }

  const loadJobs = async () => {
    const result = await getJobs()
    if (result.success && result.data) {
      setJobs(result.data)
    }
  }

  const loadContacts = async () => {
    const result = await getContacts()
    if (result.success && result.data) {
      setContacts(result.data)
    }
  }

  const loadJobsByCompany = async (companyId: string) => {
    const result = await getJobsByCompany(companyId)
    if (result.success && result.data) {
      setJobs(result.data)
    }
  }

  // Reset form when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setDate(new Date().toISOString().split('T')[0])
      setMethod('email')
      setInteractionType('networking')
      setNotes('')
      setCompanyId('')
      setJobId('')
      setNewCompanyName('')
      setNewJobTitle('')
      setNewJobCompanyId('')
      setContactSearchQuery('')
      setCompanySearchQuery('')
      setJobSearchQuery('')
      setShowNewCompany(false)
      setShowNewJob(false)
      setShowNewContact(false)
      setNewContactFirstName('')
      setNewContactLastName('')
      setNewContactEmail('')
      setSelectedContactIds(new Set([contactId]))
      setError(null)
    }
  }, [isOpen, contactId])

  const filteredCompanies = companies.filter((company) =>
    company.name.toLowerCase().includes(companySearchQuery.toLowerCase())
  )

  const filteredJobs = jobs.filter((job) =>
    job.title.toLowerCase().includes(jobSearchQuery.toLowerCase()) ||
    job.company.name.toLowerCase().includes(jobSearchQuery.toLowerCase())
  )

  const filteredContacts = contacts.filter((contact) => {
    const fullName = `${contact.firstName} ${contact.lastName}`.toLowerCase()
    const email = contact.email?.toLowerCase() || ''
    const query = contactSearchQuery.toLowerCase()
    return fullName.includes(query) || email.includes(query)
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    let finalCompanyId = companyId
    let finalJobId = jobId

    // Create new company if needed
    if (showNewCompany && newCompanyName.trim()) {
      const { createCompany } = await import('@/lib/domains/companies/actions')
      const companyResult = await createCompany({ name: newCompanyName.trim() })
      if (!companyResult.success || !companyResult.data) {
        setError('Failed to create company')
        return
      }
      finalCompanyId = companyResult.data.id
    }

    // Create new job if needed
    if (showNewJob && newJobTitle.trim()) {
      const jobCompanyId = newJobCompanyId || finalCompanyId
      if (!jobCompanyId) {
        setError('Please select a company for the new job')
        return
      }
      const jobResult = await createJob({
        companyId: jobCompanyId,
        title: newJobTitle.trim(),
      })
      if (!jobResult.success || !jobResult.data) {
        setError('Failed to create job')
        return
      }
      finalJobId = jobResult.data.id
    }

    // Create new contacts if needed
    const newContactIds: string[] = []
    if (showNewContact && newContactFirstName.trim() && newContactLastName.trim()) {
      const contactResult = await createContact({
        firstName: newContactFirstName.trim(),
        lastName: newContactLastName.trim(),
        email: newContactEmail.trim() || undefined,
      })
      if (!contactResult.success || !contactResult.data) {
        setError('Failed to create contact')
        setIsSubmitting(false)
        return
      }
      newContactIds.push(contactResult.data.id)
      // Add new contact to selection and reload contacts
      setSelectedContactIds((prev) => new Set([...prev, contactResult.data!.id]))
      await loadContacts()
    }

    // Combine selected and newly created contact IDs
    const allContactIds = Array.from(selectedContactIds).concat(newContactIds)
    if (allContactIds.length === 0) {
      setError('Please select at least one contact')
      setIsSubmitting(false)
      return
    }

    setIsSubmitting(true)

    try {
      const result = await createContactInteractionsForContacts(allContactIds, {
        method,
        interactionType,
        date: new Date(date),
        notes: notes.trim() || undefined,
        companyId: finalCompanyId || undefined,
        jobId: finalJobId || undefined,
      })

      if (result.success) {
        router.refresh()
        onClose()
      } else {
        setError(result.error || 'Failed to create interactions')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setIsSubmitting(false)
    }
  }

  const toggleContactSelection = (contactId: string) => {
    const newSelection = new Set(selectedContactIds)
    if (newSelection.has(contactId)) {
      newSelection.delete(contactId)
    } else {
      newSelection.add(contactId)
    }
    setSelectedContactIds(newSelection)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        />

        {/* Modal */}
        <div className="relative bg-white dark:bg-zinc-900 rounded-lg shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-black dark:text-zinc-50">
              Add Interaction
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

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Date */}
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Contacts Selection */}
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Contacts <span className="text-red-500">*</span>
              </label>
              {!showNewContact ? (
                <div className="space-y-2">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search for contacts..."
                      value={contactSearchQuery}
                      onChange={(e) => setContactSearchQuery(e.target.value)}
                      className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    {contactSearchQuery && filteredContacts.length > 0 && (
                      <div className="absolute z-10 w-full mt-1 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                        {filteredContacts.map((contact) => (
                          <button
                            key={contact.id}
                            type="button"
                            onClick={() => toggleContactSelection(contact.id)}
                            className={`w-full text-left px-4 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-700 ${
                              selectedContactIds.has(contact.id)
                                ? 'bg-blue-50 dark:bg-blue-900'
                                : ''
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={selectedContactIds.has(contact.id)}
                                onChange={() => {}}
                                className="rounded border-zinc-300 dark:border-zinc-600"
                              />
                              <div className="text-black dark:text-zinc-50">
                                {contact.firstName} {contact.lastName}
                                {contact.email && (
                                  <span className="text-zinc-500 dark:text-zinc-400 text-sm ml-2">
                                    ({contact.email})
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {/* Selected Contacts */}
                  {selectedContactIds.size > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {Array.from(selectedContactIds).map((id) => {
                        const contact = contacts.find((c) => c.id === id)
                        // If contact not found in list yet, show a placeholder
                        if (!contact) {
                          return (
                            <div
                              key={id}
                              className="flex items-center gap-1 px-3 py-1 bg-blue-50 dark:bg-blue-900 rounded-lg"
                            >
                              <span className="text-sm text-blue-900 dark:text-blue-100">
                                Loading...
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleContactSelection(id)}
                                className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200"
                              >
                                ×
                              </button>
                            </div>
                          )
                        }
                        return (
                          <div
                            key={id}
                            className="flex items-center gap-1 px-3 py-1 bg-blue-50 dark:bg-blue-900 rounded-lg"
                          >
                            <span className="text-sm text-blue-900 dark:text-blue-100">
                              {contact.firstName} {contact.lastName}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleContactSelection(id)}
                              className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200"
                            >
                              ×
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewContact(true)
                      setContactSearchQuery('')
                    }}
                    className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    + Create New Contact
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="First Name"
                      value={newContactFirstName}
                      onChange={(e) => setNewContactFirstName(e.target.value)}
                      className="px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <input
                      type="text"
                      placeholder="Last Name"
                      value={newContactLastName}
                      onChange={(e) => setNewContactLastName(e.target.value)}
                      className="px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <input
                    type="email"
                    placeholder="Email (optional)"
                    value={newContactEmail}
                    onChange={(e) => setNewContactEmail(e.target.value)}
                    className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewContact(false)
                      setNewContactFirstName('')
                      setNewContactLastName('')
                      setNewContactEmail('')
                    }}
                    className="text-sm text-red-600 dark:text-red-400 hover:underline"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            {/* Method */}
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Method <span className="text-red-500">*</span>
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as typeof method)}
                required
                className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="phone">Phone</option>
                <option value="slack">Slack</option>
                <option value="email">Email</option>
                <option value="sms">SMS</option>
                <option value="in_person">In Person</option>
                <option value="linkedin_message">LinkedIn Message</option>
                <option value="other">Other</option>
              </select>
            </div>

            {/* Interaction Type */}
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Type of Interaction <span className="text-red-500">*</span>
              </label>
              <select
                value={interactionType}
                onChange={(e) => setInteractionType(e.target.value as typeof interactionType)}
                required
                className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="networking">Networking</option>
                <option value="recruiter_screen">Recruiter Screen</option>
                <option value="hiring_manager_screen">Hiring Manager Screen</option>
                <option value="interview">Interview</option>
                <option value="other">Other</option>
              </select>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Notes
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Add notes about this interaction..."
              />
            </div>

            {/* Company Association */}
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Company (Optional)
              </label>
              {!showNewCompany ? (
                <div className="space-y-2">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search for a company..."
                      value={companySearchQuery}
                      onChange={(e) => setCompanySearchQuery(e.target.value)}
                      className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    {companySearchQuery && filteredCompanies.length > 0 && (
                      <div className="absolute z-10 w-full mt-1 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                        {filteredCompanies.map((company) => (
                          <button
                            key={company.id}
                            type="button"
                            onClick={() => {
                              setCompanyId(company.id)
                              setCompanySearchQuery(company.name)
                            }}
                            className={`w-full text-left px-4 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-700 ${
                              companyId === company.id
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
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowNewCompany(true)
                        setCompanyId('')
                        setCompanySearchQuery('')
                      }}
                      className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      + Create New Company
                    </button>
                    {companyId && (
                      <button
                        type="button"
                        onClick={() => {
                          setCompanyId('')
                          setCompanySearchQuery('')
                        }}
                        className="text-sm text-red-600 dark:text-red-400 hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="Enter company name..."
                    value={newCompanyName}
                    onChange={(e) => setNewCompanyName(e.target.value)}
                    className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewCompany(false)
                      setNewCompanyName('')
                    }}
                    className="text-sm text-red-600 dark:text-red-400 hover:underline"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            {/* Job Association */}
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Job (Optional)
              </label>
              {!showNewJob ? (
                <div className="space-y-2">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search for a job..."
                      value={jobSearchQuery}
                      onChange={(e) => setJobSearchQuery(e.target.value)}
                      className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    {jobSearchQuery && filteredJobs.length > 0 && (
                      <div className="absolute z-10 w-full mt-1 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                        {filteredJobs.map((job) => (
                          <button
                            key={job.id}
                            type="button"
                            onClick={() => {
                              setJobId(job.id)
                              setJobSearchQuery(`${job.title} at ${job.company.name}`)
                            }}
                            className={`w-full text-left px-4 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-700 ${
                              jobId === job.id
                                ? 'bg-blue-50 dark:bg-blue-900'
                                : ''
                            }`}
                          >
                            <div className="text-black dark:text-zinc-50">
                              {job.title} at {job.company.name}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowNewJob(true)
                        setJobId('')
                        setJobSearchQuery('')
                        // Pre-populate company if one is already selected
                        if (companyId) {
                          setNewJobCompanyId(companyId)
                          const selectedCompany = companies.find((c) => c.id === companyId)
                          if (selectedCompany) {
                            setCompanySearchQuery(selectedCompany.name)
                          }
                        }
                      }}
                      className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      + Create New Job
                    </button>
                    {jobId && (
                      <button
                        type="button"
                        onClick={() => {
                          setJobId('')
                          setJobSearchQuery('')
                        }}
                        className="text-sm text-red-600 dark:text-red-400 hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="Enter job title..."
                    value={newJobTitle}
                    onChange={(e) => setNewJobTitle(e.target.value)}
                    className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  {(!companyId || !newJobCompanyId) && (
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Search for company for this job..."
                        value={companySearchQuery}
                        onChange={(e) => setCompanySearchQuery(e.target.value)}
                        className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                      {companySearchQuery && filteredCompanies.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                          {filteredCompanies.map((company) => (
                            <button
                              key={company.id}
                              type="button"
                              onClick={() => {
                                setNewJobCompanyId(company.id)
                                setCompanySearchQuery(company.name)
                              }}
                              className={`w-full text-left px-4 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-700 ${
                                newJobCompanyId === company.id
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
                  )}
                  {companyId && newJobCompanyId && (
                    <div className="bg-blue-50 dark:bg-blue-900 rounded-lg p-3">
                      <p className="text-sm text-blue-900 dark:text-blue-100">
                        Company: {companies.find((c) => c.id === newJobCompanyId)?.name || 'Selected company'}
                      </p>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewJob(false)
                      setNewJobTitle('')
                      setNewJobCompanyId('')
                    }}
                    className="text-sm text-red-600 dark:text-red-400 hover:underline"
                  >
                    Cancel
                  </button>
                </div>
              )}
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
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Adding...' : 'Add Interaction'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

