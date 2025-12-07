'use server'

import { prisma } from '@/lib/db/prisma'
import { revalidatePath } from 'next/cache'
import type {
  CreateContactInput,
  UpdateContactInput,
  CreateContactInteractionInput,
  CreateContactCompanyRelationInput,
} from './types'

export async function createContact(input: CreateContactInput) {
  try {
    const contact = await prisma.contact.create({
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone,
        linkedInUrl: input.linkedInUrl,
        notes: input.notes,
      },
    })

    // Create initial history entry
    await prisma.contactHistory.create({
      data: {
        contactId: contact.id,
        version: 1,
        data: JSON.stringify(contact),
        changeType: 'create',
        source: 'manual',
      },
    })

    revalidatePath('/contacts')
    return { success: true, data: contact }
  } catch (error) {
    console.error('Error creating contact:', error)
    return { success: false, error: 'Failed to create contact' }
  }
}

export async function updateContact(id: string, input: UpdateContactInput) {
  try {
    const existing = await prisma.contact.findUnique({ where: { id } })
    if (!existing) {
      return { success: false, error: 'Contact not found' }
    }

    const updated = await prisma.contact.update({
      where: { id },
      data: {
        ...input,
        version: existing.version + 1,
      },
    })

    // Create history entry
    await prisma.contactHistory.create({
      data: {
        contactId: id,
        version: updated.version,
        data: JSON.stringify(updated),
        changeType: 'update',
        source: 'manual',
      },
    })

    revalidatePath('/contacts')
    revalidatePath(`/contacts/${id}`)
    return { success: true, data: updated }
  } catch (error) {
    console.error('Error updating contact:', error)
    return { success: false, error: 'Failed to update contact' }
  }
}

export async function deleteContact(id: string) {
  try {
    const contact = await prisma.contact.findUnique({ where: { id } })
    if (!contact) {
      return { success: false, error: 'Contact not found' }
    }

    // Soft delete
    await prisma.contact.update({
      where: { id },
      data: { deletedAt: new Date() },
    })

    // Create history entry
    await prisma.contactHistory.create({
      data: {
        contactId: id,
        version: contact.version + 1,
        data: JSON.stringify({ ...contact, deletedAt: new Date() }),
        changeType: 'delete',
        source: 'manual',
      },
    })

    revalidatePath('/contacts')
    return { success: true }
  } catch (error) {
    console.error('Error deleting contact:', error)
    return { success: false, error: 'Failed to delete contact' }
  }
}

export async function getContact(id: string) {
  try {
    const contact = await prisma.contact.findUnique({
      where: { id, deletedAt: null },
      include: {
        companyRelations: {
          include: {
            company: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        interactions: {
          orderBy: {
            date: 'desc',
          },
          include: {
            company: {
              select: {
                id: true,
                name: true,
              },
            },
            job: {
              select: {
                id: true,
                title: true,
                company: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    })

    return { success: true, data: contact }
  } catch (error) {
    console.error('Error fetching contact:', error)
    return { success: false, error: 'Failed to fetch contact' }
  }
}

export async function getContacts() {
  try {
    const contacts = await prisma.contact.findMany({
      where: { deletedAt: null },
      include: {
        companyRelations: {
          include: {
            company: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        interactions: {
          orderBy: {
            date: 'desc',
          },
          take: 1, // Get most recent interaction
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    })

    return { success: true, data: contacts }
  } catch (error) {
    console.error('Error fetching contacts:', error)
    if (error instanceof Error) {
      console.error('Error details:', error.message, error.stack)
    }
    return { success: false, error: error instanceof Error ? error.message : 'Failed to fetch contacts', data: [] }
  }
}

export async function createContactInteraction(input: CreateContactInteractionInput) {
  try {
    const interaction = await prisma.contactInteraction.create({
      data: {
        contactId: input.contactId,
        method: input.method,
        interactionType: input.interactionType,
        type: input.type, // Legacy field
        date: input.date || new Date(),
        notes: input.notes,
        location: input.location,
        companyId: input.companyId || null,
        jobId: input.jobId || null,
      },
      include: {
        company: {
          select: {
            id: true,
            name: true,
          },
        },
        job: {
          select: {
            id: true,
            title: true,
            company: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    })

    revalidatePath(`/contacts/${input.contactId}`)
    if (input.companyId) {
      revalidatePath(`/companies/${input.companyId}`)
    }
    if (input.jobId) {
      revalidatePath(`/jobs/${input.jobId}`)
    }
    return { success: true, data: interaction }
  } catch (error) {
    console.error('Error creating interaction:', error)
    return { success: false, error: 'Failed to create interaction' }
  }
}

export async function createContactInteractionsForContacts(
  contactIds: string[],
  interactionData: Omit<CreateContactInteractionInput, 'contactId'>
) {
  try {
    const interactions = await Promise.all(
      contactIds.map((contactId) =>
        prisma.contactInteraction.create({
          data: {
            contactId,
            method: interactionData.method,
            interactionType: interactionData.interactionType,
            type: interactionData.type,
            date: interactionData.date || new Date(),
            notes: interactionData.notes,
            location: interactionData.location,
            companyId: interactionData.companyId || null,
            jobId: interactionData.jobId || null,
          },
        })
      )
    )

    // Revalidate paths for all affected contacts
    contactIds.forEach((contactId) => {
      revalidatePath(`/contacts/${contactId}`)
    })
    if (interactionData.companyId) {
      revalidatePath(`/companies/${interactionData.companyId}`)
    }
    if (interactionData.jobId) {
      revalidatePath(`/jobs/${interactionData.jobId}`)
    }

    return { success: true, data: interactions }
  } catch (error) {
    console.error('Error creating interactions:', error)
    return { success: false, error: 'Failed to create interactions' }
  }
}

export async function createContactCompanyRelation(input: CreateContactCompanyRelationInput) {
  try {
    const relation = await prisma.contactCompanyRelation.create({
      data: {
        contactId: input.contactId,
        companyId: input.companyId,
        role: input.role,
        title: input.title,
        startDate: input.startDate,
        endDate: input.endDate,
        notes: input.notes,
      },
    })

    revalidatePath(`/contacts/${input.contactId}`)
    revalidatePath(`/companies/${input.companyId}`)
    return { success: true, data: relation }
  } catch (error) {
    console.error('Error creating company relation:', error)
    return { success: false, error: 'Failed to create company relation' }
  }
}

// Re-export merge function
import { mergeContacts as _mergeContacts } from './merge'
export const mergeContacts = _mergeContacts

export async function getInteractions() {
  try {
    const interactions = await prisma.contactInteraction.findMany({
      include: {
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        company: {
          select: {
            id: true,
            name: true,
          },
        },
        job: {
          select: {
            id: true,
            title: true,
            company: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        date: 'desc',
      },
    })

    return { success: true, data: interactions }
  } catch (error) {
    console.error('Error fetching interactions:', error)
    return { success: false, error: 'Failed to fetch interactions', data: [] }
  }
}

