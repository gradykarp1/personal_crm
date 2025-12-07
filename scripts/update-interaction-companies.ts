import { prisma } from '../lib/db/prisma'

const INDEED_COMPANY_NAME = 'Indeed.com'
const CURATIVE_COMPANY_NAME = 'Curative.ai'
const CHRISTINE_NAME = 'Christine (Fung) Carilus'

async function updateInteractionCompanies() {
  console.log('Starting Contact Interaction company updates...\n')

  // Find or create Indeed.com company
  let indeedCompany = await prisma.company.findFirst({
    where: {
      name: INDEED_COMPANY_NAME,
      deletedAt: null,
    },
  })

  if (!indeedCompany) {
    console.log(`Creating company: ${INDEED_COMPANY_NAME}`)
    indeedCompany = await prisma.company.create({
      data: {
        name: INDEED_COMPANY_NAME,
      },
    })
    console.log(`Created company ${INDEED_COMPANY_NAME} with ID: ${indeedCompany.id}\n`)
  } else {
    console.log(`Found existing company: ${INDEED_COMPANY_NAME} (ID: ${indeedCompany.id})\n`)
  }

  // Find or create Curative.ai company
  let curativeCompany = await prisma.company.findFirst({
    where: {
      name: CURATIVE_COMPANY_NAME,
      deletedAt: null,
    },
  })

  if (!curativeCompany) {
    console.log(`Creating company: ${CURATIVE_COMPANY_NAME}`)
    curativeCompany = await prisma.company.create({
      data: {
        name: CURATIVE_COMPANY_NAME,
      },
    })
    console.log(`Created company ${CURATIVE_COMPANY_NAME} with ID: ${curativeCompany.id}\n`)
  } else {
    console.log(`Found existing company: ${CURATIVE_COMPANY_NAME} (ID: ${curativeCompany.id})\n`)
  }

  // Find Christine contact - get all contacts and filter manually for case-insensitive
  const allContacts = await prisma.contact.findMany({
    where: {
      deletedAt: null,
    },
  })

  const christineContact = allContacts.find(c => {
    const firstName = c.firstName.toLowerCase()
    const lastName = c.lastName.toLowerCase()
    return (
      (firstName.includes('christine') && lastName.includes('carilus')) ||
      (firstName.includes('christine') && lastName.includes('fung'))
    )
  })

  if (!christineContact) {
    console.error(`⚠️  Contact "${CHRISTINE_NAME}" not found. Please verify the name.`)
    console.error('Continuing with updates for all other contacts...\n')
  } else {
    console.log(`Found contact: ${christineContact.firstName} ${christineContact.lastName} (ID: ${christineContact.id})\n`)
  }

  // Get all interactions
  const allInteractions = await prisma.contactInteraction.findMany({
    include: {
      contact: true,
    },
  })

  console.log(`Found ${allInteractions.length} total interactions\n`)

  let indeedUpdates = 0
  let curativeUpdates = 0
  let errors = 0

  // Update interactions
  for (const interaction of allInteractions) {
    try {
      const isChristine = christineContact && interaction.contactId === christineContact.id

      if (isChristine) {
        // Update to Curative.ai
        await prisma.contactInteraction.update({
          where: { id: interaction.id },
          data: {
            companyId: curativeCompany.id,
          },
        })
        curativeUpdates++
      } else {
        // Update to Indeed.com
        await prisma.contactInteraction.update({
          where: { id: interaction.id },
          data: {
            companyId: indeedCompany.id,
          },
        })
        indeedUpdates++
      }
    } catch (error) {
      errors++
      console.error(`Error updating interaction ${interaction.id}:`, error)
    }
  }

  console.log('\n' + '='.repeat(60))
  console.log('Update Complete!')
  console.log('='.repeat(60))
  console.log(`Interactions updated to ${INDEED_COMPANY_NAME}: ${indeedUpdates}`)
  console.log(`Interactions updated to ${CURATIVE_COMPANY_NAME}: ${curativeUpdates}`)
  console.log(`Errors: ${errors}`)
  console.log(`Total interactions processed: ${allInteractions.length}`)
}

updateInteractionCompanies()
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

