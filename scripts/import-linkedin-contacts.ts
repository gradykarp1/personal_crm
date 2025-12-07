import { prisma } from '../lib/db/prisma'
import fs from 'fs'
import path from 'path'
import { parse } from 'csv-parse/sync'

const LINKEDIN_EXPORT_PATH = path.join(process.env.HOME || '', 'Downloads/linkedin_export/Connections.csv')

interface LinkedInContact {
  'First Name': string
  'Last Name': string
  'URL': string
  'Email Address': string
  'Company': string
  'Position': string
  'Connected On': string
}

async function importContacts() {
  console.log('Starting LinkedIn contacts import...\n')

  // Read and parse CSV
  const fileContent = fs.readFileSync(LINKEDIN_EXPORT_PATH, 'utf-8')
  const lines = fileContent.split('\n')
  
  // Skip first 3 lines (note), line 4 is header
  const csvContent = lines.slice(3).join('\n')
  const contacts: LinkedInContact[] = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
  })

  console.log(`Found ${contacts.length} contacts to import\n`)

  let imported = 0
  let skipped = 0
  let errors = 0
  const companyCache = new Map<string, string>() // company name -> company id

  for (let i = 0; i < contacts.length; i++) {
    const contact = contacts[i]
    const firstName = contact['First Name']?.trim()
    const lastName = contact['Last Name']?.trim()
    const email = contact['Email Address']?.trim() || null
    const linkedInUrl = contact['URL']?.trim() || null
    const companyName = contact['Company']?.trim()
    const position = contact['Position']?.trim() || null
    const connectedOn = contact['Connected On']?.trim()

    if (!firstName || !lastName) {
      skipped++
      continue
    }

    try {
      // Create or get company
      let companyId: string | null = null
      if (companyName) {
        if (companyCache.has(companyName)) {
          companyId = companyCache.get(companyName)!
        } else {
          // Check if company exists
          const existingCompany = await prisma.company.findFirst({
            where: {
              name: companyName,
              deletedAt: null,
            },
          })

          if (existingCompany) {
            companyId = existingCompany.id
            companyCache.set(companyName, companyId)
          } else {
            // Create new company
            const newCompany = await prisma.company.create({
              data: {
                name: companyName,
              },
            })
            companyId = newCompany.id
            companyCache.set(companyName, companyId)

            // Create history
            await prisma.companyHistory.create({
              data: {
                companyId: newCompany.id,
                version: 1,
                data: JSON.stringify(newCompany),
                changeType: 'create',
                source: 'linkedin_import',
              },
            })
          }
        }
      }

      // Check if contact already exists (by email or LinkedIn URL)
      const existingContact = await prisma.contact.findFirst({
        where: {
          deletedAt: null,
          OR: [
            ...(email ? [{ email }] : []),
            ...(linkedInUrl ? [{ linkedInUrl }] : []),
          ],
        },
      })

      if (existingContact) {
        // Update existing contact if needed
        const updated = await prisma.contact.update({
          where: { id: existingContact.id },
          data: {
            firstName,
            lastName,
            email: email || existingContact.email,
            linkedInUrl: linkedInUrl || existingContact.linkedInUrl,
            version: existingContact.version + 1,
          },
        })

        // Create history
        await prisma.contactHistory.create({
          data: {
            contactId: updated.id,
            version: updated.version,
            data: JSON.stringify(updated),
            changeType: 'update',
            source: 'linkedin_import',
          },
        })

        // Create company relation if company exists and relation doesn't
        if (companyId) {
          const existingRelation = await prisma.contactCompanyRelation.findFirst({
            where: {
              contactId: updated.id,
              companyId: companyId,
              endDate: null, // Only current relations
            },
          })

          if (!existingRelation) {
            await prisma.contactCompanyRelation.create({
              data: {
                contactId: updated.id,
                companyId: companyId,
                title: position,
                startDate: connectedOn ? new Date(connectedOn) : null,
              },
            })
          }
        }

        skipped++
      } else {
        // Create new contact
        const newContact = await prisma.contact.create({
          data: {
            firstName,
            lastName,
            email,
            linkedInUrl,
            notes: position ? `Position: ${position}` : null,
          },
        })

        // Create history
        await prisma.contactHistory.create({
          data: {
            contactId: newContact.id,
            version: 1,
            data: JSON.stringify(newContact),
            changeType: 'create',
            source: 'linkedin_import',
          },
        })

        // Create company relation if company exists
        if (companyId) {
          await prisma.contactCompanyRelation.create({
            data: {
              contactId: newContact.id,
              companyId: companyId,
              title: position,
              startDate: connectedOn ? new Date(connectedOn) : null,
            },
          })
        }

        imported++
      }

      // Progress update every 100 contacts
      if ((i + 1) % 100 === 0) {
        console.log(`Processed ${i + 1}/${contacts.length} contacts... (${imported} imported, ${skipped} skipped, ${errors} errors)`)
      }
    } catch (error) {
      errors++
      console.error(`Error importing contact ${firstName} ${lastName}:`, error)
    }
  }

  console.log('\n' + '='.repeat(60))
  console.log('Import Complete!')
  console.log('='.repeat(60))
  console.log(`Total contacts processed: ${contacts.length}`)
  console.log(`New contacts imported: ${imported}`)
  console.log(`Existing contacts skipped: ${skipped}`)
  console.log(`Errors: ${errors}`)
  console.log(`Companies created/cached: ${companyCache.size}`)
}

importContacts()
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

