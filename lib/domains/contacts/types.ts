import { Contact, ContactCompanyRelation, ContactInteraction } from '@prisma/client'

export type ContactWithRelations = Contact & {
  companyRelations: (ContactCompanyRelation & {
    company: { id: string; name: string }
  })[]
  interactions: (ContactInteraction & {
    company?: { id: string; name: string } | null
    job?: { id: string; title: string; company: { id: string; name: string } } | null
  })[]
}

export type CreateContactInput = {
  firstName: string
  lastName: string
  email?: string
  phone?: string
  linkedInUrl?: string
  notes?: string
}

export type UpdateContactInput = Partial<CreateContactInput>

export type CreateContactInteractionInput = {
  contactId: string
  method: 'phone' | 'slack' | 'email' | 'sms' | 'in_person' | 'linkedin_message' | 'other'
  interactionType: 'networking' | 'recruiter_screen' | 'hiring_manager_screen' | 'interview' | 'other'
  date?: Date
  notes?: string
  location?: string
  companyId?: string
  jobId?: string
  // Legacy field for backward compatibility
  type?: string
}

export type CreateContactCompanyRelationInput = {
  contactId: string
  companyId: string
  role?: string
  title?: string
  startDate?: Date
  endDate?: Date
  notes?: string
}

