'use client'

import { useState } from 'react'
import InteractionsTable from './InteractionsTable'
import InteractionFilter from './InteractionFilter'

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

interface InteractionsSectionProps {
  interactions: Interaction[]
}

export default function InteractionsSection({ interactions }: InteractionsSectionProps) {
  const [filteredInteractions, setFilteredInteractions] = useState<Interaction[]>(interactions)

  return (
    <>
      <InteractionFilter
        interactions={interactions}
        onFilteredInteractionsChange={setFilteredInteractions}
      />
      <InteractionsTable interactions={filteredInteractions} />
    </>
  )
}

