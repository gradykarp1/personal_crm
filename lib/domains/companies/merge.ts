'use server'

import { prisma } from '@/lib/db/prisma'
import { revalidatePath } from 'next/cache'

/**
 * Merges two companies into one, maintaining history for both.
 * The source company will be soft-deleted and all relationships moved to the target.
 * 
 * @param targetId - The ID of the company to keep (merge into)
 * @param sourceId - The ID of the company to merge from (will be deleted)
 */
export async function mergeCompanies(targetId: string, sourceId: string) {
  try {
    // Validate that both companies exist and are not deleted
    const [target, source] = await Promise.all([
      prisma.company.findUnique({
        where: { id: targetId, deletedAt: null },
        include: {
          jobs: true,
          companyRelations: true,
        },
      }),
      prisma.company.findUnique({
        where: { id: sourceId, deletedAt: null },
        include: {
          jobs: true,
          companyRelations: true,
        },
      }),
    ])

    if (!target) {
      return { success: false, error: 'Target company not found' }
    }

    if (!source) {
      return { success: false, error: 'Source company not found' }
    }

    if (targetId === sourceId) {
      return { success: false, error: 'Cannot merge a company with itself' }
    }

    // Create history entries for both companies before merging
    const mergeNote = `Merged: ${source.name} (${sourceId}) into ${target.name} (${targetId})`

    // History for target company
    await prisma.companyHistory.create({
      data: {
        companyId: targetId,
        version: target.version + 1,
        data: JSON.stringify({ ...target, mergeNote }),
        changeType: 'merge',
        source: 'manual',
      },
    })

    // History for source company
    await prisma.companyHistory.create({
      data: {
        companyId: sourceId,
        version: source.version + 1,
        data: JSON.stringify({ ...source, mergedInto: targetId, mergeNote }),
        changeType: 'merge',
        source: 'manual',
      },
    })

    // Update target company with any missing information from source
    const updatedTarget = await prisma.company.update({
      where: { id: targetId },
      data: {
        website: target.website || source.website || null,
        linkedInUrl: target.linkedInUrl || source.linkedInUrl || null,
        industry: target.industry || source.industry || null,
        size: target.size || source.size || null,
        location: target.location || source.location || null,
        notes: target.notes
          ? `${target.notes}\n\n--- Merged from ${source.name} ---\n${source.notes || ''}`
          : source.notes || null,
        version: target.version + 1,
      },
    })

    // Move jobs from source to target
    await prisma.job.updateMany({
      where: { companyId: sourceId },
      data: { companyId: targetId },
    })

    // Move company relations from source to target
    // Need to handle potential duplicates - if target already has relation with same contact
    for (const relation of source.companyRelations) {
      // Check if target already has a relation with this contact
      const existingRelation = await prisma.contactCompanyRelation.findFirst({
        where: {
          contactId: relation.contactId,
          companyId: targetId,
          endDate: null, // Only check current relations
        },
      })

      if (existingRelation) {
        // Update existing relation if source has more recent info
        await prisma.contactCompanyRelation.update({
          where: { id: existingRelation.id },
          data: {
            title: existingRelation.title || relation.title || null,
            role: existingRelation.role || relation.role || null,
            startDate: existingRelation.startDate || relation.startDate || null,
            notes: existingRelation.notes
              ? `${existingRelation.notes}\n\nMerged: ${relation.notes || ''}`
              : relation.notes || null,
          },
        })
        // Delete the source relation
        await prisma.contactCompanyRelation.delete({
          where: { id: relation.id },
        })
      } else {
        // Move the relation to target
        await prisma.contactCompanyRelation.update({
          where: { id: relation.id },
          data: {
            companyId: targetId,
          },
        })
      }
    }

    // Soft delete the source company
    await prisma.company.update({
      where: { id: sourceId },
      data: {
        deletedAt: new Date(),
        version: source.version + 1,
      },
    })

    revalidatePath('/companies')
    revalidatePath(`/companies/${targetId}`)
    revalidatePath(`/companies/${sourceId}`)

    return {
      success: true,
      data: {
        target: updatedTarget,
        mergedFrom: source,
        message: `Successfully merged ${source.name} into ${target.name}`,
      },
    }
  } catch (error) {
    console.error('Error merging companies:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to merge companies',
    }
  }
}

