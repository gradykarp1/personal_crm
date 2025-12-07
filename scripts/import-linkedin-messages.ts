import { prisma } from '../lib/db/prisma'
import fs from 'fs'
import path from 'path'
import { parse } from 'csv-parse/sync'

const LINKEDIN_EXPORT_PATH = path.join(process.env.HOME || '', 'Downloads/linkedin_export/messages.csv')
const CUTOFF_DATE = new Date('2025-12-01T00:00:00Z')
const YOUR_NAME = 'Grady Karp'
const LINKEDIN_MEMBER = 'LinkedIn Member'

interface LinkedInMessage {
  [key: string]: string // Flexible to handle various CSV structures
}

interface UnmatchedContact {
  name: string
  email?: string
  linkedInUrl?: string
  messageDate: string
  messageContent: string
}

async function importMessages() {
  console.log('Starting LinkedIn messages import...\n')
  console.log(`Only importing messages with DATE after ${CUTOFF_DATE.toISOString()}\n`)
  console.log(`Excluding messages from "${LINKEDIN_MEMBER}"\n`)

  if (!fs.existsSync(LINKEDIN_EXPORT_PATH)) {
    console.error(`File not found: ${LINKEDIN_EXPORT_PATH}`)
    console.error('Please ensure your LinkedIn export is in ~/Downloads/linkedin_export/')
    process.exit(1)
  }

  // Read and parse CSV
  const fileContent = fs.readFileSync(LINKEDIN_EXPORT_PATH, 'utf-8')
  const messages: LinkedInMessage[] = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
  })

  console.log(`Found ${messages.length} total messages in CSV\n`)

  const unmatchedContacts: UnmatchedContact[] = []
  let skippedBeforeCutoff = 0
  let skippedLinkedInMember = 0
  let processed = 0
  let imported = 0
  let skipped = 0
  let errors = 0

  // Process each message individually
  for (const message of messages) {
    processed++
    
    // Try to find FROM field - common column names
    const from = 
      message['FROM'] || 
      message['From'] || 
      message['from'] ||
      message['Sender'] || 
      message['sender'] ||
      message['From Name'] ||
      message['from_name'] ||
      ''

    // Try to find TO field - common column names
    const to = 
      message['TO'] || 
      message['To'] || 
      message['to'] ||
      message['Recipient'] || 
      message['recipient'] ||
      message['To Name'] ||
      message['to_name'] ||
      ''

    // Skip messages from LinkedIn Member
    if (from === LINKEDIN_MEMBER || to === LINKEDIN_MEMBER) {
      skippedLinkedInMember++
      continue
    }

    // Try to find DATE field - common column names
    const dateStr = 
      message['DATE'] || 
      message['Date'] || 
      message['date'] ||
      message['Sent Date'] || 
      message['sent_date'] ||
      message['Created Date'] ||
      message['created_date'] ||
      message['Timestamp'] ||
      message['timestamp'] ||
      ''

    if (!dateStr) {
      console.warn(`Message ${processed} missing DATE, skipping`)
      continue
    }

    const messageDate = new Date(dateStr)
    
    // Validate date
    if (isNaN(messageDate.getTime())) {
      console.warn(`Message ${processed} has invalid DATE "${dateStr}", skipping`)
      continue
    }

    // Only include messages with DATE after December 1, 2025
    if (messageDate < CUTOFF_DATE) {
      skippedBeforeCutoff++
      continue
    }

    // Try to find content - common column names
    const content = 
      message['CONTENT'] ||
      message['Content'] || 
      message['content'] ||
      message['Message'] || 
      message['message'] ||
      message['Body'] ||
      message['body'] ||
      message['Text'] ||
      message['text'] ||
      ''

    // Determine which contact to match based on FROM field
    const isFromYou = from.trim() === YOUR_NAME
    const contactNameToMatch = isFromYou ? to.trim() : from.trim()

    if (!contactNameToMatch) {
      console.warn(`Message ${processed} missing contact name (FROM: "${from}", TO: "${to}"), skipping`)
      continue
    }

    // Try to find LinkedIn URL and email for the contact
    // Common column names - these might be in separate columns or embedded
    const linkedInUrl = 
      message['LinkedIn URL'] ||
      message['LinkedInURL'] ||
      message['linkedin_url'] ||
      message['Profile URL'] ||
      message['profile_url'] ||
      message['URL'] ||
      message['url'] ||
      ''

    const email = 
      message['Email'] ||
      message['email'] ||
      message['Email Address'] ||
      message['email_address'] ||
      ''

    // Find contact: match by LinkedIn URL first, then email, then name
    let contact = null

    // Step 1: Try to find contact by LinkedIn URL first
    if (linkedInUrl) {
      contact = await prisma.contact.findFirst({
        where: {
          deletedAt: null,
          linkedInUrl: linkedInUrl,
        },
      })
    }

    // Step 2: If not found by LinkedIn URL, try by email address
    if (!contact && email) {
      contact = await prisma.contact.findFirst({
        where: {
          deletedAt: null,
          email: email,
        },
      })
    }

    // Step 3: If still not found, try by name
    if (!contact) {
      const nameParts = contactNameToMatch.trim().split(/\s+/)
      if (nameParts.length >= 2) {
        const firstName = nameParts[0]
        const lastName = nameParts.slice(1).join(' ')
        
        // Get all contacts with matching name (case-insensitive search)
        const allContacts = await prisma.contact.findMany({
          where: {
            deletedAt: null,
          },
        })

        // Filter by name (case-insensitive)
        const matchingContacts = allContacts.filter(c => {
          const cFirstName = c.firstName.toLowerCase()
          const cLastName = c.lastName.toLowerCase()
          const searchFirstName = firstName.toLowerCase()
          const searchLastName = lastName.toLowerCase()
          
          return (
            (cFirstName.includes(searchFirstName) && cLastName.includes(searchLastName)) ||
            (cFirstName.includes(searchLastName) && cLastName.includes(searchFirstName))
          )
        })

        // Prefer contact with LinkedIn URL, then email
        if (matchingContacts.length > 0) {
          const contactsWithLinkedIn = matchingContacts.filter(c => c.linkedInUrl)
          if (contactsWithLinkedIn.length > 0) {
            contact = contactsWithLinkedIn[0]
          } else {
            const contactsWithEmail = matchingContacts.filter(c => c.email)
            if (contactsWithEmail.length > 0) {
              contact = contactsWithEmail[0]
            } else {
              contact = matchingContacts[0]
            }
          }
        }
      }
    }

    if (!contact) {
      // Log for manual review
      unmatchedContacts.push({
        name: contactNameToMatch,
        email: email || undefined,
        linkedInUrl: linkedInUrl || undefined,
        messageDate: messageDate.toISOString(),
        messageContent: content.substring(0, 100) + (content.length > 100 ? '...' : ''),
      })
      continue
    }

    // Check if interaction already exists for this message
    // We'll use a combination of contact, date, and content snippet to detect duplicates
    const contentSnippet = content.substring(0, 50)
    const existingInteraction = await prisma.contactInteraction.findFirst({
      where: {
        contactId: contact.id,
        method: 'linkedin_message',
        date: {
          gte: new Date(messageDate.getTime() - 60000), // Within 1 minute
          lte: new Date(messageDate.getTime() + 60000),
        },
        notes: {
          contains: contentSnippet,
        },
      },
    })

    if (existingInteraction) {
      skipped++
      continue
    }

    // Create interaction for this message
    try {
      await prisma.contactInteraction.create({
        data: {
          contactId: contact.id,
          method: 'linkedin_message',
          interactionType: 'networking',
          date: messageDate,
          notes: content || `LinkedIn message ${isFromYou ? 'to' : 'from'} ${contactNameToMatch}`,
          type: 'linkedin_message', // Legacy field
        },
      })

      imported++
    } catch (error) {
      errors++
      console.error(`Error creating interaction for message ${processed}:`, error)
    }

    // Progress update every 100 messages
    if (processed % 100 === 0) {
      console.log(`Processed ${processed}/${messages.length} messages... (${imported} imported, ${skipped} skipped, ${errors} errors)`)
    }
  }

  // Write unmatched contacts to a log file
  if (unmatchedContacts.length > 0) {
    const logPath = path.join(process.cwd(), 'linkedin-messages-unmatched.log')
    const logContent = unmatchedContacts
      .map(
        (uc) =>
          `Name: ${uc.name}\nEmail: ${uc.email || 'N/A'}\nLinkedIn URL: ${uc.linkedInUrl || 'N/A'}\nDate: ${uc.messageDate}\nContent Preview: ${uc.messageContent}\n---\n`
      )
      .join('\n')

    fs.writeFileSync(logPath, logContent, 'utf-8')
    console.log(`\n⚠️  ${unmatchedContacts.length} unmatched contacts logged to: ${logPath}`)
  }

  console.log('\n' + '='.repeat(60))
  console.log('Import Complete!')
  console.log('='.repeat(60))
  console.log(`Total messages processed: ${processed}`)
  console.log(`Skipped before cutoff date: ${skippedBeforeCutoff}`)
  console.log(`Skipped from LinkedIn Member: ${skippedLinkedInMember}`)
  console.log(`Interactions created: ${imported}`)
  console.log(`Interactions skipped (already exist): ${skipped}`)
  console.log(`Errors: ${errors}`)
  console.log(`Unmatched contacts (see log file): ${unmatchedContacts.length}`)
}

importMessages()
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
