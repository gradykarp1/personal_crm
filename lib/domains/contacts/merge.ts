'use server'

import { prisma } from '@/lib/db/prisma'
import { revalidatePath } from 'next/cache'

/**
 * Merges two contacts into one, maintaining history for both.
 * The source contact will be soft-deleted and all relationships moved to the target.
 * 
 * @param targetId - The ID of the contact to keep (merge into)
 * @param sourceId - The ID of the contact to merge from (will be deleted)
 */
export async function mergeContacts(targetId: string, sourceId: string) {
  try {
    // Validate that both contacts exist and are not deleted
    const [target, source] = await Promise.all([
      prisma.contact.findUnique({
        where: { id: targetId, deletedAt: null },
        include: {
          companyRelations: true,
          interactions: true,
          applicationReferrals: true,
          applicationInterviewers: true,
          applicationRecruiters: true,
        },
      }),
      prisma.contact.findUnique({
        where: { id: sourceId, deletedAt: null },
        include: {
          companyRelations: true,
          interactions: true,
          applicationReferrals: true,
          applicationInterviewers: true,
          applicationRecruiters: true,
        },
      }),
    ])

    if (!target) {
      return { success: false, error: 'Target contact not found' }
    }

    if (!source) {
      return { success: false, error: 'Source contact not found' }
    }

    if (targetId === sourceId) {
      return { success: false, error: 'Cannot merge a contact with itself' }
    }

    // Create history entries for both contacts before merging
    const mergeNote = `Merged: ${source.firstName} ${source.lastName} (${sourceId}) into ${target.firstName} ${target.lastName} (${targetId})`

    // History for target contact
    await prisma.contactHistory.create({
      data: {
        contactId: targetId,
        version: target.version + 1,
        data: JSON.stringify({ ...target, mergeNote }),
        changeType: 'merge',
        source: 'manual',
      },
    })

    // History for source contact
    await prisma.contactHistory.create({
      data: {
        contactId: sourceId,
        version: source.version + 1,
        data: JSON.stringify({ ...source, mergedInto: targetId, mergeNote }),
        changeType: 'merge',
        source: 'manual',
      },
    })

    // Update target contact with any missing information from source
    const updatedTarget = await prisma.contact.update({
      where: { id: targetId },
      data: {
        email: target.email || source.email || null,
        phone: target.phone || source.phone || null,
        linkedInUrl: target.linkedInUrl || source.linkedInUrl || null,
        notes: target.notes
          ? `${target.notes}\n\n--- Merged from ${source.firstName} ${source.lastName} ---\n${source.notes || ''}`
          : source.notes || null,
        version: target.version + 1,
      },
    })

    // Move company relations from source to target
    for (const relation of source.companyRelations) {
      // Check if target already has a relation with this company
      const existingRelation = await prisma.contactCompanyRelation.findFirst({
        where: {
          contactId: targetId,
          companyId: relation.companyId,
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
            contactId: targetId,
          },
        })
      }
    }

    // Move interactions from source to target
    await prisma.contactInteraction.updateMany({
      where: { contactId: sourceId },
      data: { contactId: targetId },
    })

    // Move application referrals from source to target
    await prisma.jobApplicationReferral.updateMany({
      where: { contactId: sourceId },
      data: { contactId: targetId },
    })

    // Move application interviewers from source to target
    await prisma.jobApplicationInterviewer.updateMany({
      where: { contactId: sourceId },
      data: { contactId: targetId },
    })

    // Move application recruiters from source to target
    await prisma.jobApplicationRecruiter.updateMany({
      where: { contactId: sourceId },
      data: { contactId: targetId },
    })

    // Soft delete the source contact
    await prisma.contact.update({
      where: { id: sourceId },
      data: {
        deletedAt: new Date(),
        version: source.version + 1,
      },
    })

    revalidatePath('/contacts')
    revalidatePath(`/contacts/${targetId}`)
    revalidatePath(`/contacts/${sourceId}`)

    return {
      success: true,
      data: {
        target: updatedTarget,
        mergedFrom: source,
        message: `Successfully merged ${source.firstName} ${source.lastName} into ${target.firstName} ${target.lastName}`,
      },
    }
  } catch (error) {
    console.error('Error merging contacts:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to merge contacts',
    }
  }
}

