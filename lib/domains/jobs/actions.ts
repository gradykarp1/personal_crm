'use server'

import { prisma } from '@/lib/db/prisma'
import { revalidatePath } from 'next/cache'
import type { CreateJobInput, UpdateJobInput } from './types'

export async function createJob(input: CreateJobInput) {
  try {
    const job = await prisma.job.create({
      data: {
        companyId: input.companyId,
        title: input.title,
        description: input.description,
        url: input.url,
        location: input.location,
        remote: input.remote ?? false,
        salaryMin: input.salaryMin,
        salaryMax: input.salaryMax,
        currency: input.currency || 'USD',
        status: input.status || 'open',
        postedDate: input.postedDate,
        notes: input.notes,
      },
    })

    // Create initial history entry
    await prisma.jobHistory.create({
      data: {
        jobId: job.id,
        version: 1,
        data: JSON.stringify(job),
        changeType: 'create',
        source: 'manual',
      },
    })

    revalidatePath('/jobs')
    revalidatePath(`/companies/${input.companyId}`)
    return { success: true, data: job }
  } catch (error) {
    console.error('Error creating job:', error)
    return { success: false, error: 'Failed to create job' }
  }
}

export async function updateJob(id: string, input: UpdateJobInput) {
  try {
    const existing = await prisma.job.findUnique({ where: { id } })
    if (!existing) {
      return { success: false, error: 'Job not found' }
    }

    const updated = await prisma.job.update({
      where: { id },
      data: {
        ...input,
        version: existing.version + 1,
      },
    })

    // Create history entry
    await prisma.jobHistory.create({
      data: {
        jobId: id,
        version: updated.version,
        data: JSON.stringify(updated),
        changeType: 'update',
        source: 'manual',
      },
    })

    revalidatePath('/jobs')
    revalidatePath(`/jobs/${id}`)
    revalidatePath(`/companies/${updated.companyId}`)
    return { success: true, data: updated }
  } catch (error) {
    console.error('Error updating job:', error)
    return { success: false, error: 'Failed to update job' }
  }
}

export async function deleteJob(id: string) {
  try {
    const job = await prisma.job.findUnique({ where: { id } })
    if (!job) {
      return { success: false, error: 'Job not found' }
    }

    // Soft delete
    await prisma.job.update({
      where: { id },
      data: { deletedAt: new Date() },
    })

    // Create history entry
    await prisma.jobHistory.create({
      data: {
        jobId: id,
        version: job.version + 1,
        data: JSON.stringify({ ...job, deletedAt: new Date() }),
        changeType: 'delete',
        source: 'manual',
      },
    })

    revalidatePath('/jobs')
    revalidatePath(`/companies/${job.companyId}`)
    return { success: true }
  } catch (error) {
    console.error('Error deleting job:', error)
    return { success: false, error: 'Failed to delete job' }
  }
}

export async function getJob(id: string) {
  try {
    const job = await prisma.job.findUnique({
      where: { id, deletedAt: null },
      include: {
        company: {
          select: {
            id: true,
            name: true,
          },
        },
        applications: {
          where: { deletedAt: null },
          include: {
            _count: {
              select: {
                referrals: true,
                interviewers: true,
              },
            },
          },
        },
        _count: {
          select: {
            applications: { where: { deletedAt: null } },
          },
        },
      },
    })

    return { success: true, data: job }
  } catch (error) {
    console.error('Error fetching job:', error)
    return { success: false, error: 'Failed to fetch job' }
  }
}

export async function getJobs() {
  try {
    const jobs = await prisma.job.findMany({
      where: { deletedAt: null },
      include: {
        company: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            applications: { where: { deletedAt: null } },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return { success: true, data: jobs }
  } catch (error) {
    console.error('Error fetching jobs:', error)
    if (error instanceof Error) {
      console.error('Error details:', error.message, error.stack)
    }
    return { success: false, error: error instanceof Error ? error.message : 'Failed to fetch jobs', data: [] }
  }
}

export async function getJobsByCompany(companyId: string) {
  try {
    const jobs = await prisma.job.findMany({
      where: {
        companyId,
        deletedAt: null,
      },
      include: {
        _count: {
          select: {
            applications: { where: { deletedAt: null } },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return { success: true, data: jobs }
  } catch (error) {
    console.error('Error fetching jobs by company:', error)
    return { success: false, error: 'Failed to fetch jobs' }
  }
}

