'use server'

import { prisma } from '@/lib/db/prisma'
import { revalidatePath } from 'next/cache'
import type {
  CreateProfileInput,
  UpdateProfileInput,
  CreateResumeInput,
  UpdateResumeInput,
  CreateCoverLetterInput,
  UpdateCoverLetterInput,
} from './types'

export async function createProfile(input: CreateProfileInput) {
  try {
    const profile = await prisma.personalProfile.create({
      data: {
        skills: JSON.stringify(input.skills),
        experience: JSON.stringify(input.experience),
        education: JSON.stringify(input.education),
        keywords: JSON.stringify(input.keywords || []),
        tags: JSON.stringify(input.tags || []),
        recommendationsReceived: JSON.stringify([]),
      },
    })

    revalidatePath('/profile')
    return { success: true, data: profile }
  } catch (error) {
    console.error('Error creating profile:', error)
    return { success: false, error: 'Failed to create profile' }
  }
}

export async function updateProfile(id: string, input: UpdateProfileInput) {
  try {
    const existing = await prisma.personalProfile.findUnique({ where: { id } })
    if (!existing) {
      return { success: false, error: 'Profile not found' }
    }

    const updateData: Record<string, string> = {}
    if (input.skills !== undefined) {
      updateData.skills = JSON.stringify(input.skills)
    }
    if (input.experience !== undefined) {
      updateData.experience = JSON.stringify(input.experience)
    }
    if (input.education !== undefined) {
      updateData.education = JSON.stringify(input.education)
    }
    if (input.keywords !== undefined) {
      updateData.keywords = JSON.stringify(input.keywords)
    }
    if (input.tags !== undefined) {
      updateData.tags = JSON.stringify(input.tags)
    }

    const updated = await prisma.personalProfile.update({
      where: { id },
      data: updateData,
    })

    revalidatePath('/profile')
    return { success: true, data: updated }
  } catch (error) {
    console.error('Error updating profile:', error)
    return { success: false, error: 'Failed to update profile' }
  }
}

export async function getProfile(id?: string) {
  try {
    // If no ID provided, get the first (or only) profile
    const profile = id
      ? await prisma.personalProfile.findUnique({
          where: { id },
          include: {
            resumes: {
              orderBy: { updatedAt: 'desc' },
            },
            coverLetters: {
              orderBy: { updatedAt: 'desc' },
            },
          },
        })
      : await prisma.personalProfile.findFirst({
          include: {
            resumes: {
              orderBy: { updatedAt: 'desc' },
            },
            coverLetters: {
              orderBy: { updatedAt: 'desc' },
            },
          },
        })

    return { success: true, data: profile }
  } catch (error) {
    console.error('Error fetching profile:', error)
    return { success: false, error: 'Failed to fetch profile' }
  }
}

export async function createResume(input: CreateResumeInput) {
  try {
    const resume = await prisma.resume.create({
      data: {
        profileId: input.profileId,
        name: input.name,
        content: input.content,
        fileUrl: input.fileUrl,
        keywords: JSON.stringify(input.keywords || []),
        skills: JSON.stringify(input.skills || []),
        summary: input.summary,
      },
    })

    revalidatePath('/profile')
    return { success: true, data: resume }
  } catch (error) {
    console.error('Error creating resume:', error)
    return { success: false, error: 'Failed to create resume' }
  }
}

export async function updateResume(input: UpdateResumeInput) {
  try {
    const { id, ...updateData } = input
    const existing = await prisma.resume.findUnique({ where: { id } })
    if (!existing) {
      return { success: false, error: 'Resume not found' }
    }

    const data: Record<string, unknown> = { ...updateData }
    if (updateData.keywords !== undefined) {
      data.keywords = JSON.stringify(updateData.keywords)
    }
    if (updateData.skills !== undefined) {
      data.skills = JSON.stringify(updateData.skills)
    }
    if (updateData.version !== undefined) {
      data.version = existing.version + 1
    } else {
      data.version = existing.version
    }

    const updated = await prisma.resume.update({
      where: { id },
      data,
    })

    revalidatePath('/profile')
    return { success: true, data: updated }
  } catch (error) {
    console.error('Error updating resume:', error)
    return { success: false, error: 'Failed to update resume' }
  }
}

export async function deleteResume(id: string) {
  try {
    await prisma.resume.delete({
      where: { id },
    })

    revalidatePath('/profile')
    return { success: true }
  } catch (error) {
    console.error('Error deleting resume:', error)
    return { success: false, error: 'Failed to delete resume' }
  }
}

export async function createCoverLetter(input: CreateCoverLetterInput) {
  try {
    const coverLetter = await prisma.coverLetter.create({
      data: {
        profileId: input.profileId,
        name: input.name,
        content: input.content,
        templateId: input.templateId,
      },
    })

    revalidatePath('/profile')
    return { success: true, data: coverLetter }
  } catch (error) {
    console.error('Error creating cover letter:', error)
    return { success: false, error: 'Failed to create cover letter' }
  }
}

export async function updateCoverLetter(input: UpdateCoverLetterInput) {
  try {
    const { id, ...updateData } = input
    const existing = await prisma.coverLetter.findUnique({ where: { id } })
    if (!existing) {
      return { success: false, error: 'Cover letter not found' }
    }

    const updated = await prisma.coverLetter.update({
      where: { id },
      data: updateData,
    })

    revalidatePath('/profile')
    return { success: true, data: updated }
  } catch (error) {
    console.error('Error updating cover letter:', error)
    return { success: false, error: 'Failed to update cover letter' }
  }
}

export async function deleteCoverLetter(id: string) {
  try {
    await prisma.coverLetter.delete({
      where: { id },
    })

    revalidatePath('/profile')
    return { success: true }
  } catch (error) {
    console.error('Error deleting cover letter:', error)
    return { success: false, error: 'Failed to delete cover letter' }
  }
}

