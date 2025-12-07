'use client'

import { useState, useMemo } from 'react'
import InteractionGroup from './InteractionGroup'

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

interface InteractionsTableProps {
  interactions: Interaction[]
}

type SortField = 'date' | 'contact' | 'company' | 'job' | 'method' | 'type'
type SortDirection = 'asc' | 'desc'

const methodLabels: Record<string, string> = {
  phone: 'Phone',
  slack: 'Slack',
  email: 'Email',
  sms: 'SMS',
  in_person: 'In Person',
  linkedin_message: 'LinkedIn Message',
  other: 'Other',
}

const interactionTypeLabels: Record<string, string> = {
  networking: 'Networking',
  recruiter_screen: 'Recruiter Screen',
  hiring_manager_screen: 'Hiring Manager Screen',
  interview: 'Interview',
  other: 'Other',
}

export default function InteractionsTable({ interactions }: InteractionsTableProps) {
  const [sortField, setSortField] = useState<SortField>('date')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')

  const sortedInteractions = useMemo(() => {
    const sorted = [...interactions].sort((a, b) => {
      let aValue: string | number
      let bValue: string | number

      switch (sortField) {
        case 'date':
          aValue = new Date(a.date as string).getTime()
          bValue = new Date(b.date as string).getTime()
          break
        case 'contact':
          aValue = `${a.contact.firstName} ${a.contact.lastName}`.toLowerCase()
          bValue = `${b.contact.firstName} ${b.contact.lastName}`.toLowerCase()
          break
        case 'company':
          aValue = a.company?.name.toLowerCase() || ''
          bValue = b.company?.name.toLowerCase() || ''
          break
        case 'job':
          aValue = a.job?.title.toLowerCase() || ''
          bValue = b.job?.title.toLowerCase() || ''
          break
        case 'method':
          aValue = methodLabels[a.method] || a.method
          bValue = methodLabels[b.method] || b.method
          break
        case 'type':
          aValue = interactionTypeLabels[a.interactionType] || a.interactionType
          bValue = interactionTypeLabels[b.interactionType] || b.interactionType
          break
        default:
          return 0
      }

      if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1
      if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1
      return 0
    })

    return sorted
  }, [interactions, sortField, sortDirection])

  // Group consecutive interactions with same contact, method, type, and company
  const groupedInteractions = useMemo(() => {
    const groups: Interaction[][] = []
    let currentGroup: Interaction[] = []

    for (let i = 0; i < sortedInteractions.length; i++) {
      const interaction = sortedInteractions[i]
      const prevInteraction = i > 0 ? sortedInteractions[i - 1] : null

      // Check if this interaction should be grouped with the previous one
      const shouldGroup =
        prevInteraction &&
        interaction.contact.id === prevInteraction.contact.id &&
        interaction.method === prevInteraction.method &&
        interaction.interactionType === prevInteraction.interactionType &&
        (interaction.company?.id || null) === (prevInteraction.company?.id || null)

      if (shouldGroup && currentGroup.length > 0) {
        currentGroup.push(interaction)
      } else {
        if (currentGroup.length > 0) {
          groups.push(currentGroup)
        }
        currentGroup = [interaction]
      }
    }

    if (currentGroup.length > 0) {
      groups.push(currentGroup)
    }

    return groups
  }, [sortedInteractions])

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) {
      return (
        <svg className="w-4 h-4 ml-1 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
        </svg>
      )
    }
    return sortDirection === 'asc' ? (
      <svg className="w-4 h-4 ml-1 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
      </svg>
    ) : (
      <svg className="w-4 h-4 ml-1 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    )
  }

  if (interactions.length === 0) {
    return (
      <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 p-12 text-center">
        <p className="text-zinc-500 dark:text-zinc-400">No interactions found</p>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-800 overflow-hidden">
      {/* Sortable Header */}
      <div className="bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-6 py-3">
        <div className="grid grid-cols-6 gap-4 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
          <div
            className="flex items-center cursor-pointer hover:text-zinc-700 dark:hover:text-zinc-300"
            onClick={() => handleSort('date')}
          >
            Date
            <SortIcon field="date" />
          </div>
          <div
            className="flex items-center cursor-pointer hover:text-zinc-700 dark:hover:text-zinc-300"
            onClick={() => handleSort('contact')}
          >
            Contact
            <SortIcon field="contact" />
          </div>
          <div
            className="flex items-center cursor-pointer hover:text-zinc-700 dark:hover:text-zinc-300"
            onClick={() => handleSort('method')}
          >
            Method
            <SortIcon field="method" />
          </div>
          <div
            className="flex items-center cursor-pointer hover:text-zinc-700 dark:hover:text-zinc-300"
            onClick={() => handleSort('type')}
          >
            Type
            <SortIcon field="type" />
          </div>
          <div
            className="flex items-center cursor-pointer hover:text-zinc-700 dark:hover:text-zinc-300"
            onClick={() => handleSort('company')}
          >
            Company
            <SortIcon field="company" />
          </div>
          <div
            className="flex items-center cursor-pointer hover:text-zinc-700 dark:hover:text-zinc-300"
            onClick={() => handleSort('job')}
          >
            Job
            <SortIcon field="job" />
          </div>
        </div>
      </div>

      {/* Grouped Interactions */}
      <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {groupedInteractions.map((group, groupIndex) => (
          <div key={`group-${groupIndex}`} className="px-6 py-4">
            <InteractionGroup interactions={group} showContact={true} />
          </div>
        ))}
      </div>
    </div>
  )
}

