'use server'

import { prisma } from '@/lib/db/prisma'
import { revalidatePath } from 'next/cache'
import type {
  CreateApplicationInput,
  UpdateApplicationInput,
  UpdateApplicationStatusInput,
} from './types'

export async function createApplication(input: CreateApplicationInput) {
  try {
    const application = await prisma.jobApplication.create({
      data: {
        jobId: input.jobId,
        profileId: input.profileId,
        status: input.status || 'applied',
        appliedDate: input.appliedDate || new Date(),
        notes: input.notes,
        resumeId: input.resumeId,
        coverLetterId: input.coverLetterId,
      },
    })

    // Create initial status history
    await prisma.jobApplicationStatusHistory.create({
      data: {
        applicationId: application.id,
        status: application.status,
      },
    })

    // Create initial history entry
    await prisma.jobApplicationHistory.create({
      data: {
        applicationId: application.id,
        version: 1,
        data: JSON.stringify(application),
        changeType: 'create',
        source: 'manual',
      },
    })

    const job = await prisma.job.findUnique({
      where: { id: input.jobId },
      select: { companyId: true },
    })

    revalidatePath('/applications')
    revalidatePath(`/jobs/${input.jobId}`)
    if (job) {
      revalidatePath(`/companies/${job.companyId}`)
    }
    return { success: true, data: application }
  } catch (error) {
    console.error('Error creating application:', error)
    return { success: false, error: 'Failed to create application' }
  }
}

export async function updateApplication(input: UpdateApplicationInput) {
  try {
    const { id, ...updateData } = input
    const existing = await prisma.jobApplication.findUnique({ where: { id } })
    if (!existing) {
      return { success: false, error: 'Application not found' }
    }

    const updated = await prisma.jobApplication.update({
      where: { id },
      data: {
        ...updateData,
        version: existing.version + 1,
      },
    })

    // Create history entry
    await prisma.jobApplicationHistory.create({
      data: {
        applicationId: id,
        version: updated.version,
        data: JSON.stringify(updated),
        changeType: 'update',
        source: 'manual',
      },
    })

    revalidatePath('/applications')
    revalidatePath(`/applications/${id}`)
    revalidatePath(`/jobs/${updated.jobId}`)
    return { success: true, data: updated }
  } catch (error) {
    console.error('Error updating application:', error)
    return { success: false, error: 'Failed to update application' }
  }
}

export async function updateApplicationStatus(input: UpdateApplicationStatusInput) {
  try {
    const existing = await prisma.jobApplication.findUnique({
      where: { id: input.applicationId },
    })
    if (!existing) {
      return { success: false, error: 'Application not found' }
    }

    const updated = await prisma.jobApplication.update({
      where: { id: input.applicationId },
      data: {
        status: input.status,
        version: existing.version + 1,
      },
    })

    // Create status history entry
    await prisma.jobApplicationStatusHistory.create({
      data: {
        applicationId: input.applicationId,
        status: input.status,
        notes: input.notes,
      },
    })

    // Create history entry
    await prisma.jobApplicationHistory.create({
      data: {
        applicationId: input.applicationId,
        version: updated.version,
        data: JSON.stringify(updated),
        changeType: 'update',
        source: 'manual',
      },
    })

    revalidatePath('/applications')
    revalidatePath(`/applications/${input.applicationId}`)
    revalidatePath(`/jobs/${updated.jobId}`)
    return { success: true, data: updated }
  } catch (error) {
    console.error('Error updating application status:', error)
    return { success: false, error: 'Failed to update application status' }
  }
}

export async function deleteApplication(id: string) {
  try {
    const application = await prisma.jobApplication.findUnique({ where: { id } })
    if (!application) {
      return { success: false, error: 'Application not found' }
    }

    // Soft delete
    await prisma.jobApplication.update({
      where: { id },
      data: { deletedAt: new Date() },
    })

    // Create history entry
    await prisma.jobApplicationHistory.create({
      data: {
        applicationId: id,
        version: application.version + 1,
        data: JSON.stringify({ ...application, deletedAt: new Date() }),
        changeType: 'delete',
        source: 'manual',
      },
    })

    revalidatePath('/applications')
    revalidatePath(`/jobs/${application.jobId}`)
    return { success: true }
  } catch (error) {
    console.error('Error deleting application:', error)
    return { success: false, error: 'Failed to delete application' }
  }
}

export async function getApplication(id: string) {
  try {
    const application = await prisma.jobApplication.findUnique({
      where: { id, deletedAt: null },
      include: {
        job: {
          include: {
            company: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        referrals: {
          include: {
            contact: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        interviewers: {
          include: {
            contact: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        recruiters: {
          include: {
            contact: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        statusHistory: {
          orderBy: {
            changedAt: 'desc',
          },
        },
      },
    })

    return { success: true, data: application }
  } catch (error) {
    console.error('Error fetching application:', error)
    return { success: false, error: 'Failed to fetch application' }
  }
}

export async function getApplications() {
  try {
    const applications = await prisma.jobApplication.findMany({
      where: { deletedAt: null },
      include: {
        job: {
          include: {
            company: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            referrals: true,
            interviewers: true,
            recruiters: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return { success: true, data: applications }
  } catch (error) {
    console.error('Error fetching applications:', error)
    if (error instanceof Error) {
      console.error('Error details:', error.message, error.stack)
    }
    return { success: false, error: error instanceof Error ? error.message : 'Failed to fetch applications', data: [] }
  }
}

export async function addApplicationReferral(applicationId: string, contactId: string, notes?: string) {
  try {
    const referral = await prisma.jobApplicationReferral.create({
      data: {
        applicationId,
        contactId,
        notes,
      },
    })

    revalidatePath(`/applications/${applicationId}`)
    return { success: true, data: referral }
  } catch (error) {
    console.error('Error adding referral:', error)
    return { success: false, error: 'Failed to add referral' }
  }
}

export async function addApplicationInterviewer(
  applicationId: string,
  contactId: string,
  round?: string,
  scheduledDate?: Date,
  notes?: string
) {
  try {
    const interviewer = await prisma.jobApplicationInterviewer.create({
      data: {
        applicationId,
        contactId,
        round,
        scheduledDate,
        notes,
      },
    })

    revalidatePath(`/applications/${applicationId}`)
    return { success: true, data: interviewer }
  } catch (error) {
    console.error('Error adding interviewer:', error)
    return { success: false, error: 'Failed to add interviewer' }
  }
}

export async function addApplicationRecruiter(
  applicationId: string,
  contactId: string,
  isPrimary: boolean = true,
  notes?: string
) {
  try {
    const recruiter = await prisma.jobApplicationRecruiter.create({
      data: {
        applicationId,
        contactId,
        isPrimary,
        notes,
      },
    })

    revalidatePath(`/applications/${applicationId}`)
    return { success: true, data: recruiter }
  } catch (error) {
    console.error('Error adding recruiter:', error)
    return { success: false, error: 'Failed to add recruiter' }
  }
}

