import { Company } from '@prisma/client'

export type CompanyWithRelations = Company & {
  _count: {
    jobs: number
    companyRelations: number
  }
}

export type CreateCompanyInput = {
  name: string
  website?: string
  linkedInUrl?: string
  industry?: string
  size?: string
  location?: string
  notes?: string
}

export type UpdateCompanyInput = Partial<CreateCompanyInput>

