# Merge Functions Documentation

## Overview

Two merge functions have been created to combine duplicate entities while maintaining complete history:

1. **`mergeContacts`** - Combines two contacts into one
2. **`mergeCompanies`** - Combines two companies into one

## Features

- ✅ **History Preservation**: Both entities get history entries before merging
- ✅ **Relationship Migration**: All relationships are moved from source to target
- ✅ **Data Merging**: Missing information from source is added to target
- ✅ **Duplicate Handling**: Smart handling of duplicate relationships
- ✅ **Soft Delete**: Source entity is soft-deleted (not permanently removed)
- ✅ **Audit Trail**: Complete merge information stored in history

## Usage

### Merge Contacts

```typescript
import { mergeContacts } from '@/lib/domains/contacts/actions'

// Merge source contact into target contact
const result = await mergeContacts(targetId, sourceId)

if (result.success) {
  console.log(result.data.message)
  // Source contact is now soft-deleted
  // All relationships moved to target
} else {
  console.error(result.error)
}
```

### Merge Companies

```typescript
import { mergeCompanies } from '@/lib/domains/companies/actions'

// Merge source company into target company
const result = await mergeCompanies(targetId, sourceId)

if (result.success) {
  console.log(result.data.message)
  // Source company is now soft-deleted
  // All relationships moved to target
} else {
  console.error(result.error)
}
```

## What Gets Merged

### Contacts Merge

**Data Merged:**
- Email (if target doesn't have one)
- Phone (if target doesn't have one)
- LinkedIn URL (if target doesn't have one)
- Notes (combined with separator)

**Relationships Moved:**
- Company relations (with duplicate detection)
- Interactions
- Application referrals
- Application interviewers
- Application recruiters

**History Created:**
- Target contact: History entry with merge note
- Source contact: History entry with merge note and `mergedInto` field

### Companies Merge

**Data Merged:**
- Website (if target doesn't have one)
- LinkedIn URL (if target doesn't have one)
- Industry (if target doesn't have one)
- Size (if target doesn't have one)
- Location (if target doesn't have one)
- Notes (combined with separator)

**Relationships Moved:**
- Jobs (all jobs moved to target company)
- Contact-company relations (with duplicate detection)

**History Created:**
- Target company: History entry with merge note
- Source company: History entry with merge note and `mergedInto` field

## Example Use Cases

### Example 1: Merge Duplicate Companies

You have "Indeed.com" and "Indeed" as separate companies. Merge them:

```typescript
// Keep "Indeed.com", merge "Indeed" into it
const result = await mergeCompanies(
  'cmit62vgk0000rlmp8wf6wmsb', // Indeed.com (target)
  'cmit62vgt000srlmp7l41tpl0'  // Indeed (source)
)
```

### Example 2: Merge Duplicate Contacts

You have the same person with different email addresses:

```typescript
const result = await mergeContacts(
  targetContactId,  // Keep this one
  sourceContactId   // Merge this one into target
)
```

## Safety Features

1. **Validation**: Both entities must exist and not be deleted
2. **Self-merge Prevention**: Cannot merge an entity with itself
3. **Transaction Safety**: All operations are atomic (if one fails, all fail)
4. **History Preservation**: Both entities maintain their history
5. **Soft Delete**: Source entity is not permanently deleted, can be recovered

## Error Handling

The functions return:
```typescript
{
  success: boolean
  data?: {
    target: Entity
    mergedFrom: Entity
    message: string
  }
  error?: string
}
```

Common errors:
- `"Target contact not found"` - Target doesn't exist or is deleted
- `"Source contact not found"` - Source doesn't exist or is deleted
- `"Cannot merge a contact with itself"` - Same ID provided for both

## Notes

- The source entity is soft-deleted (deletedAt is set)
- All relationships are preserved and moved to the target
- History entries are created for both entities before merging
- The merge note includes both entity names and IDs for traceability
- Duplicate relationships are intelligently merged (e.g., if both contacts have a relation with the same company, the data is combined)

