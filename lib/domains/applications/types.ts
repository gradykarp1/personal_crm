import { JobApplication } from '@prisma/client'

export type ApplicationWithRelations = JobApplication & {
  job: {
    id: string
    title: string
    company: {
      id: string
      name: string
    }
  }
  referrals: Array<{
    id: string
    contact: {
      id: string
      firstName: string
      lastName: string
    }
  }>
  interviewers: Array<{
    id: string
    contact: {
      id: string
      firstName: string
      lastName: string
    }
    round?: string
    scheduledDate?: Date
  }>
  recruiters: Array<{
    id: string
    contact: {
      id: string
      firstName: string
      lastName: string
    }
  }>
}

export type CreateApplicationInput = {
  jobId: string
  profileId?: string
  status?: string
  appliedDate?: Date
  notes?: string
  resumeId?: string
  coverLetterId?: string
}

export type UpdateApplicationInput = Partial<CreateApplicationInput> & {
  id: string
}

export type UpdateApplicationStatusInput = {
  applicationId: string
  status: string
  notes?: string
}

