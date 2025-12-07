import { prisma } from '../lib/db/prisma'
import fs from 'fs'
import path from 'path'
import { parse } from 'csv-parse/sync'

const LINKEDIN_EXPORT_PATH = path.join(process.env.HOME || '', 'Downloads/linkedin_export')

interface RecommendationGiven {
  'First Name': string
  'Last Name': string
  'Company': string
  'Job Title': string
  'Text': string
  'Creation Date': string
  'Status': string
}

interface RecommendationReceived {
  'First Name': string
  'Last Name': string
  'Company': string
  'Job Title': string
  'Text': string
  'Creation Date': string
  'Status': string
}

async function importRecommendations() {
  console.log('Starting LinkedIn recommendations import...\n')

  // Import Recommendations Given (as ContactInteractions)
  console.log('Importing Recommendations Given...')
  const givenContent = fs.readFileSync(
    path.join(LINKEDIN_EXPORT_PATH, 'Recommendations_Given.csv'),
    'utf-8'
  )
  const given: RecommendationGiven[] = parse(givenContent, {
    columns: true,
    skip_empty_lines: true,
  })

  let givenProcessed = 0
  let givenCreated = 0

  for (const rec of given) {
    const firstName = rec['First Name']?.trim()
    const lastName = rec['Last Name']?.trim()
    if (!firstName || !lastName) {
      continue
    }

    try {
      // Find contact by name (case-insensitive matching in JavaScript)
      // SQLite doesn't support case-insensitive mode, so we'll fetch and filter
      const allContacts = await prisma.contact.findMany({
        where: { deletedAt: null },
        select: { id: true, firstName: true, lastName: true },
      })

      const contact = allContacts.find(
        (c) =>
          c.firstName.toLowerCase().includes(firstName.toLowerCase()) &&
          c.lastName.toLowerCase().includes(lastName.toLowerCase())
      )

      if (contact) {
        // Create interaction for recommendation given
        await prisma.contactInteraction.create({
          data: {
            contactId: contact.id,
            type: 'linkedin_recommendation_given',
            date: rec['Creation Date'] ? new Date(rec['Creation Date']) : new Date(),
            notes: `Recommendation for ${rec['Job Title'] || 'position'} at ${rec['Company'] || 'company'}:\n\n${rec['Text'] || ''}`,
          },
        })
        givenCreated++
      }

      givenProcessed++

      if (givenProcessed % 10 === 0) {
        console.log(`  Processed ${givenProcessed}/${given.length} recommendations given...`)
      }
    } catch (error) {
      console.error(`Error processing recommendation given for ${firstName} ${lastName}:`, error)
    }
  }

  // Import Recommendations Received (to PersonalProfile)
  console.log('\nImporting Recommendations Received...')
  const receivedContent = fs.readFileSync(
    path.join(LINKEDIN_EXPORT_PATH, 'Recommendations_Received.csv'),
    'utf-8'
  )
  const received: RecommendationReceived[] = parse(receivedContent, {
    columns: true,
    skip_empty_lines: true,
  })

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
  }

  const recommendationsData = received.map((rec) => ({
    authorFirstName: rec['First Name']?.trim() || '',
    authorLastName: rec['Last Name']?.trim() || '',
    authorCompany: rec['Company']?.trim() || '',
    authorJobTitle: rec['Job Title']?.trim() || '',
    text: rec['Text']?.trim() || '',
    creationDate: rec['Creation Date']?.trim() || '',
    status: rec['Status']?.trim() || '',
  }))

  // Update profile with recommendations
  await prisma.personalProfile.update({
    where: { id: profile.id },
    data: {
      recommendationsReceived: JSON.stringify(recommendationsData),
    },
  })

  console.log('\n' + '='.repeat(60))
  console.log('Import Complete!')
  console.log('='.repeat(60))
  console.log(`Recommendations Given:`)
  console.log(`  - Processed: ${givenProcessed}`)
  console.log(`  - Created as interactions: ${givenCreated}`)
  console.log(`Recommendations Received:`)
  console.log(`  - Imported to profile: ${recommendationsData.length}`)
}

importRecommendations()
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

