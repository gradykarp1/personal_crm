'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Interaction {
  id: string
  date: Date | string
  method: string
  interactionType: string
  notes?: string | null
  location?: string | null
  contact?: {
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

interface InteractionGroupProps {
  interactions: Interaction[]
  showContact?: boolean
  onContextMenu?: (e: React.MouseEvent) => void
}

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

export default function InteractionGroup({
  interactions,
  showContact = false,
  onContextMenu,
}: InteractionGroupProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  if (interactions.length === 0) return null

  // Sort by date to get most recent
  const sortedInteractions = [...interactions].sort((a, b) => {
    const dateA = new Date(a.date as string).getTime()
    const dateB = new Date(b.date as string).getTime()
    return dateB - dateA
  })

  const mostRecent = sortedInteractions[0]
  const contact = mostRecent.contact || null
  const company = mostRecent.company
  const method = methodLabels[mostRecent.method] || mostRecent.method
  const type = interactionTypeLabels[mostRecent.interactionType] || mostRecent.interactionType
  const mostRecentDate = new Date(mostRecent.date as string)

  return (
    <div className="last:border-0">
      {/* Collapsed/Summary View */}
      <div
        className="cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg p-2 -mx-2"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {showContact ? (
          // Table layout for dashboard
          <div className="grid grid-cols-6 gap-4 items-center">
            <div className="flex items-center gap-2">
              <svg
                className={`w-4 h-4 text-zinc-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {interactions.length}
              </span>
              <span className="text-sm text-black dark:text-zinc-50">
                {mostRecentDate.toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            </div>
            {contact && (
              <div className="text-sm">
                <Link
                  href={`/contacts/${contact.id}`}
                  className="text-blue-600 dark:text-blue-400 hover:underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  {contact.firstName} {contact.lastName}
                </Link>
              </div>
            )}
            <div className="text-sm text-zinc-600 dark:text-zinc-400">{method}</div>
            <div className="text-sm text-zinc-600 dark:text-zinc-400">{type}</div>
            {company ? (
              <div className="text-sm">
                <Link
                  href={`/companies/${company.id}`}
                  className="text-blue-600 dark:text-blue-400 hover:underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  {company.name}
                </Link>
              </div>
            ) : (
              <div className="text-sm text-zinc-400 dark:text-zinc-600">—</div>
            )}
            <div className="text-sm text-zinc-400 dark:text-zinc-600">—</div>
          </div>
        ) : (
          // List layout for contact details
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <svg
                className={`w-4 h-4 text-zinc-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {interactions.length} {interactions.length === 1 ? 'message' : 'messages'}
              </span>
            </div>
            <div className="text-sm text-black dark:text-zinc-50">
              {mostRecentDate.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })}
            </div>
            <div className="text-sm text-zinc-600 dark:text-zinc-400">{method}</div>
            <div className="text-sm text-zinc-600 dark:text-zinc-400">{type}</div>
            {company && (
              <div className="text-sm">
                <Link
                  href={`/companies/${company.id}`}
                  className="text-blue-600 dark:text-blue-400 hover:underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  {company.name}
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Expanded View */}
      {isExpanded && (
        <div className="mt-4 space-y-4 pl-6 border-l-2 border-zinc-200 dark:border-zinc-800 ml-2">
          {sortedInteractions.map((interaction) => (
            <div key={interaction.id} className="pt-2">
              <div className="flex items-center gap-2 mb-1">
                <p className="font-medium text-black dark:text-zinc-50 text-sm">
                  {interactionTypeLabels[interaction.interactionType] || interaction.interactionType}
                </p>
                <span className="text-zinc-400 dark:text-zinc-600">•</span>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  {methodLabels[interaction.method] || interaction.method}
                </p>
                <span className="text-zinc-400 dark:text-zinc-600">•</span>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  {new Date(interaction.date as string).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
              {interaction.location && (
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                  📍 {interaction.location}
                </p>
              )}
              {interaction.job && (
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                  <Link
                    href={`/jobs/${interaction.job.id}`}
                    className="text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    💼 {interaction.job.title} at {interaction.job.company.name}
                  </Link>
                </p>
              )}
              {interaction.notes && (
                <p
                  className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 whitespace-pre-wrap select-text cursor-text"
                  onContextMenu={onContextMenu}
                >
                  {interaction.notes}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

