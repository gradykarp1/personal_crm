import { prisma } from '../lib/db/prisma'
import fs from 'fs'
import path from 'path'
import { parse } from 'csv-parse/sync'

const LINKEDIN_EXPORT_PATH = path.join(process.env.HOME || '', 'Downloads/linkedin_export')

interface Position {
  'Company Name': string
  'Title': string
  'Description': string
  'Location': string
  'Started On': string
  'Finished On': string
}

interface Education {
  'School Name': string
  'Start Date': string
  'End Date': string
  'Notes': string
  'Degree Name': string
  'Activities': string
}

async function importProfileData() {
  console.log('Starting LinkedIn profile data import...\n')

  // Get or create personal profile
  let profile = await prisma.personalProfile.findFirst()
  if (!profile) {
    profile = await prisma.personalProfile.create({
      data: {
        skills: JSON.stringify([]),
        experience: JSON.stringify([]),
        education: JSON.stringify([]),
        keywords: JSON.stringify([]),
        recommendationsReceived: JSON.stringify([]),
        tags: JSON.stringify([]),
      },
    })
    console.log('Created new personal profile')
  }

  // Import Positions
  console.log('\nImporting Positions...')
  const positionsContent = fs.readFileSync(
    path.join(LINKEDIN_EXPORT_PATH, 'Positions.csv'),
    'utf-8'
  )
  const positions: Position[] = parse(positionsContent, {
    columns: true,
    skip_empty_lines: true,
  })

  const experienceData = positions.map((pos) => ({
    company: pos['Company Name']?.trim() || '',
    title: pos['Title']?.trim() || '',
    description: pos['Description']?.trim() || '',
    location: pos['Location']?.trim() || '',
    startDate: pos['Started On']?.trim() || '',
    endDate: pos['Finished On']?.trim() || '',
  }))

  // Import Education
  console.log('Importing Education...')
  const educationContent = fs.readFileSync(
    path.join(LINKEDIN_EXPORT_PATH, 'Education.csv'),
    'utf-8'
  )
  const education: Education[] = parse(educationContent, {
    columns: true,
    skip_empty_lines: true,
  })

  const educationData = education.map((edu) => ({
    school: edu['School Name']?.trim() || '',
    startDate: edu['Start Date']?.trim() || '',
    endDate: edu['End Date']?.trim() || '',
    degree: edu['Degree Name']?.trim() || '',
    notes: edu['Notes']?.trim() || '',
    activities: edu['Activities']?.trim() || '',
  }))

  // Import Skills
  console.log('Importing Skills...')
  const skillsContent = fs.readFileSync(
    path.join(LINKEDIN_EXPORT_PATH, 'Skills.csv'),
    'utf-8'
  )
  const skillsLines = skillsContent.split('\n').filter((line) => line.trim() && line.trim() !== 'Name')
  const skillsData = skillsLines.map((line) => line.trim()).filter(Boolean)

  // Update profile
  await prisma.personalProfile.update({
    where: { id: profile.id },
    data: {
      experience: JSON.stringify(experienceData),
      education: JSON.stringify(educationData),
      skills: JSON.stringify(skillsData),
    },
  })

  console.log(`\n✅ Profile data imported:`)
  console.log(`   - ${experienceData.length} positions`)
  console.log(`   - ${educationData.length} education entries`)
  console.log(`   - ${skillsData.length} skills`)
}

importProfileData()
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

