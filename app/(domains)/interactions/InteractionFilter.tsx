'use client'

import { useState } from 'react'

interface Interaction {
  id: string
  date: Date | string
  method: string
  interactionType: string
  contact: {
    id: string
    firstName: string
    lastName: string
    email?: string | null
  }
  company?: {
    id: string
    name: string
  } | null
  job?: {
    id: string
    title: string
    company: {
      id: string
      name: string
    }
  } | null
}

interface InteractionFilterProps {
  interactions: Interaction[]
  onFilteredInteractionsChange: (filtered: Interaction[]) => void
}

export default function InteractionFilter({
  interactions,
  onFilteredInteractionsChange,
}: InteractionFilterProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const handleSearchChange = (query: string) => {
    setSearchQuery(query)

    if (!query.trim()) {
      onFilteredInteractionsChange(interactions)
      return
    }

    const queryLower = query.toLowerCase()

    // Filter interactions where the search query matches:
    // - Contact name
    // - Contact email
    // - Company name
    // - Job title
    // - Method
    // - Interaction type
    const filtered = interactions.filter((interaction) => {
      const contactName = `${interaction.contact.firstName} ${interaction.contact.lastName}`.toLowerCase()
      const contactEmail = interaction.contact.email?.toLowerCase() || ''
      const companyName = interaction.company?.name.toLowerCase() || ''
      const jobTitle = interaction.job?.title.toLowerCase() || ''
      const jobCompanyName = interaction.job?.company.name.toLowerCase() || ''
      const method = interaction.method.toLowerCase()
      const interactionType = interaction.interactionType.toLowerCase()

      return (
        contactName.includes(queryLower) ||
        contactEmail.includes(queryLower) ||
        companyName.includes(queryLower) ||
        jobTitle.includes(queryLower) ||
        jobCompanyName.includes(queryLower) ||
        method.includes(queryLower) ||
        interactionType.includes(queryLower)
      )
    })

    onFilteredInteractionsChange(filtered)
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
          placeholder="Search interactions by contact, company, job, method, or type..."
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

