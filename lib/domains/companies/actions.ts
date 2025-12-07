'use server'

import { prisma } from '@/lib/db/prisma'
import { revalidatePath } from 'next/cache'
import type { CreateCompanyInput, UpdateCompanyInput } from './types'

export async function createCompany(input: CreateCompanyInput) {
  try {
    const company = await prisma.company.create({
      data: {
        name: input.name,
        website: input.website,
        linkedInUrl: input.linkedInUrl,
        industry: input.industry,
        size: input.size,
        location: input.location,
        notes: input.notes,
      },
    })

    // Create initial history entry
    await prisma.companyHistory.create({
      data: {
        companyId: company.id,
        version: 1,
        data: JSON.stringify(company),
        changeType: 'create',
        source: 'manual',
      },
    })

    revalidatePath('/companies')
    return { success: true, data: company }
  } catch (error) {
    console.error('Error creating company:', error)
    return { success: false, error: 'Failed to create company' }
  }
}

export async function updateCompany(id: string, input: UpdateCompanyInput) {
  try {
    const existing = await prisma.company.findUnique({ where: { id } })
    if (!existing) {
      return { success: false, error: 'Company not found' }
    }

    const updated = await prisma.company.update({
      where: { id },
      data: {
        ...input,
        version: existing.version + 1,
      },
    })

    // Create history entry
    await prisma.companyHistory.create({
      data: {
        companyId: id,
        version: updated.version,
        data: JSON.stringify(updated),
        changeType: 'update',
        source: 'manual',
      },
    })

    revalidatePath('/companies')
    revalidatePath(`/companies/${id}`)
    return { success: true, data: updated }
  } catch (error) {
    console.error('Error updating company:', error)
    return { success: false, error: 'Failed to update company' }
  }
}

export async function deleteCompany(id: string) {
  try {
    const company = await prisma.company.findUnique({ where: { id } })
    if (!company) {
      return { success: false, error: 'Company not found' }
    }

    // Soft delete
    await prisma.company.update({
      where: { id },
      data: { deletedAt: new Date() },
    })

    // Create history entry
    await prisma.companyHistory.create({
      data: {
        companyId: id,
        version: company.version + 1,
        data: JSON.stringify({ ...company, deletedAt: new Date() }),
        changeType: 'delete',
        source: 'manual',
      },
    })

    revalidatePath('/companies')
    return { success: true }
  } catch (error) {
    console.error('Error deleting company:', error)
    return { success: false, error: 'Failed to delete company' }
  }
}

export async function getCompany(id: string) {
  try {
    const company = await prisma.company.findUnique({
      where: { id, deletedAt: null },
      include: {
        jobs: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
        },
        companyRelations: {
          include: {
            contact: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        _count: {
          select: {
            jobs: { where: { deletedAt: null } },
            companyRelations: true,
          },
        },
      },
    })

    return { success: true, data: company }
  } catch (error) {
    console.error('Error fetching company:', error)
    return { success: false, error: 'Failed to fetch company' }
  }
}

export async function getCompanies() {
  try {
    const companies = await prisma.company.findMany({
      where: { deletedAt: null },
      include: {
        _count: {
          select: {
            jobs: { where: { deletedAt: null } },
            companyRelations: true,
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    })

    return { success: true, data: companies }
  } catch (error) {
    console.error('Error fetching companies:', error)
    if (error instanceof Error) {
      console.error('Error details:', error.message, error.stack)
    }
    return { success: false, error: error instanceof Error ? error.message : 'Failed to fetch companies', data: [] }
  }
}

// Re-export merge function
import { mergeCompanies as _mergeCompanies } from './merge'
export const mergeCompanies = _mergeCompanies

