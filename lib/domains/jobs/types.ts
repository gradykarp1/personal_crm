import { Job } from '@prisma/client'

export type JobWithRelations = Job & {
  company: {
    id: string
    name: string
  }
  _count: {
    applications: number
  }
}

export type CreateJobInput = {
  companyId: string
  title: string
  description?: string
  url?: string
  location?: string
  remote?: boolean
  salaryMin?: number
  salaryMax?: number
  currency?: string
  status?: string
  postedDate?: Date
  notes?: string
}

export type UpdateJobInput = Partial<CreateJobInput>

