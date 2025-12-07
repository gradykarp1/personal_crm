import { prisma } from '../lib/db/prisma'
import fs from 'fs'
import path from 'path'
import { parse } from 'csv-parse/sync'

const LINKEDIN_EXPORT_PATH = path.join(process.env.HOME || '', 'Downloads/linkedin_export')

interface CompanyFollow {
  'Organization': string
  'Followed On': string
}

async function importCompanyFollows() {
  console.log('Starting LinkedIn company follows import...\n')

  const followsContent = fs.readFileSync(
    path.join(LINKEDIN_EXPORT_PATH, 'Company Follows.csv'),
    'utf-8'
  )
  const follows: CompanyFollow[] = parse(followsContent, {
    columns: true,
    skip_empty_lines: true,
  })

  console.log(`Found ${follows.length} company follows to process\n`)

  let processed = 0
  let companiesCreated = 0
  let companiesUpdated = 0

  for (const follow of follows) {
    const companyName = follow['Organization']?.trim()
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
            notes: `LinkedIn: Followed on ${follow['Followed On'] || 'Unknown date'}`,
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
            source: 'linkedin_company_follow_import',
          },
        })
      } else {
        // Update existing company with follow information
        const existingNotes = company.notes || ''
        const followNote = `LinkedIn: Followed on ${follow['Followed On'] || 'Unknown date'}`
        const updatedNotes = existingNotes
          ? `${existingNotes}\n${followNote}`
          : followNote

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
            source: 'linkedin_company_follow_import',
          },
        })

        companiesUpdated++
      }

      processed++

      if (processed % 10 === 0) {
        console.log(`Processed ${processed}/${follows.length} follows...`)
      }
    } catch (error) {
      console.error(`Error processing follow for ${companyName}:`, error)
    }
  }

  console.log('\n' + '='.repeat(60))
  console.log('Import Complete!')
  console.log('='.repeat(60))
  console.log(`Total follows processed: ${processed}`)
  console.log(`Companies created: ${companiesCreated}`)
  console.log(`Companies updated: ${companiesUpdated}`)
}

importCompanyFollows()
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

