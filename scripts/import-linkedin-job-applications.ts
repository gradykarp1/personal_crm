import { prisma } from '../lib/db/prisma'
import fs from 'fs'
import path from 'path'
import { parse } from 'csv-parse/sync'

const LINKEDIN_EXPORT_PATH = path.join(process.env.HOME || '', 'Downloads/linkedin_export')

interface JobApplication {
  'Application Date': string
  'Contact Email': string
  'Contact Phone Number': string
  'Company Name': string
  'Job Title': string
  'Job Url': string
  'Resume Name': string
  'Question And Answers': string
}

async function importJobApplications() {
  console.log('Starting LinkedIn job applications import...\n')

  const applicationsContent = fs.readFileSync(
    path.join(LINKEDIN_EXPORT_PATH, 'Jobs/Job Applications.csv'),
    'utf-8'
  )
  const applications: JobApplication[] = parse(applicationsContent, {
    columns: true,
    skip_empty_lines: true,
  })

  console.log(`Found ${applications.length} job applications to process\n`)

  let processed = 0
  let companiesCreated = 0
  let companiesUpdated = 0

  for (const app of applications) {
    const companyName = app['Company Name']?.trim()
    if (!companyName) {
      continue
    }

    try {
      // Find or create company
      let company = await prisma.company.findFirst({
        where: {
          name: companyName,
          deletedAt: null,
        },
      })

      if (!company) {
        company = await prisma.company.create({
          data: {
            name: companyName,
          },
        })
        companiesCreated++

        // Create history
        await prisma.companyHistory.create({
          data: {
            companyId: company.id,
            version: 1,
            data: JSON.stringify(company),
            changeType: 'create',
            source: 'linkedin_job_application_import',
          },
        })
      }

      // Build note content
      const noteParts: string[] = []
      noteParts.push(`LinkedIn Job Application`)
      noteParts.push(`Application Date: ${app['Application Date'] || 'Unknown'}`)
      if (app['Job Title']) {
        noteParts.push(`Job Title: ${app['Job Title']}`)
      }
      if (app['Job Url']) {
        noteParts.push(`Job URL: ${app['Job Url']}`)
      }
      if (app['Resume Name']) {
        noteParts.push(`Resume Used: ${app['Resume Name']}`)
      }
      if (app['Question And Answers']) {
        noteParts.push(`\nApplication Questions & Answers:\n${app['Question And Answers']}`)
      }

      const newNote = noteParts.join('\n')

      // Update company notes
      const existingNotes = company.notes || ''
      const updatedNotes = existingNotes
        ? `${existingNotes}\n\n---\n${newNote}`
        : newNote

      await prisma.company.update({
        where: { id: company.id },
        data: {
          notes: updatedNotes,
          version: company.version + 1,
        },
      })

      // Create history
      await prisma.companyHistory.create({
        data: {
          companyId: company.id,
          version: company.version + 1,
          data: JSON.stringify({ ...company, notes: updatedNotes }),
          changeType: 'update',
          source: 'linkedin_job_application_import',
        },
      })

      companiesUpdated++
      processed++

      if (processed % 10 === 0) {
        console.log(`Processed ${processed}/${applications.length} applications...`)
      }
    } catch (error) {
      console.error(`Error processing application for ${companyName}:`, error)
    }
  }

  console.log('\n' + '='.repeat(60))
  console.log('Import Complete!')
  console.log('='.repeat(60))
  console.log(`Total applications processed: ${processed}`)
  console.log(`Companies created: ${companiesCreated}`)
  console.log(`Companies updated: ${companiesUpdated}`)
}

importJobApplications()
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

