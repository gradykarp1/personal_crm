import { PersonalProfile, Resume, CoverLetter } from '@prisma/client'

export type ProfileWithDocuments = PersonalProfile & {
  resumes: Resume[]
  coverLetters: CoverLetter[]
}

export type CreateProfileInput = {
  skills: string[]
  experience: unknown[]
  education: unknown[]
  keywords?: string[]
  tags?: string[]
}

export type UpdateProfileInput = Partial<CreateProfileInput>

export type CreateResumeInput = {
  profileId: string
  name: string
  content: string
  fileUrl?: string
  keywords?: string[]
  skills?: string[]
  summary?: string
}

export type UpdateResumeInput = Partial<CreateResumeInput> & {
  id: string
}

export type CreateCoverLetterInput = {
  profileId: string
  name: string
  content: string
  templateId?: string
}

export type UpdateCoverLetterInput = Partial<CreateCoverLetterInput> & {
  id: string
}

