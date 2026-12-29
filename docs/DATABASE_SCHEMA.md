# Database Schema — logical model

This is a logical schema for Dexie/IndexedDB. Use stable string IDs and schema versioning.

## Tables

### lexemes
- id: string (PK)
- primaryFormId: string
- recommendedLevel: `N5 | N4 | null`
- topicIds: string[]
- status: `verified | needs_review | unverified | rejected`
- createdAt, updatedAt: ISO strings

### forms
- id: string (PK)
- lexemeId: string (indexed)
- text: string
- script: `kanji | hiragana | katakana | mixed`
- isPrimary: boolean

### readings
- id: string (PK)
- lexemeId: string (indexed)
- text: string
- readingType: `kana | romaji`
- sourceIds: string[]

### senses
- id: string (PK)
- lexemeId: string (indexed)
- glosses: string[]
- partOfSpeech: string[]
- usageNote?: string
- sourceIds: string[]

### levelAssignments
- id: string (PK)
- lexemeId: string (indexed)
- level: `N5 | N4`
- sourceId: string
- confidence: `high | medium | low`
- notes?: string

### textbookMappings
- id: string (PK)
- lexemeId: string (indexed)
- textbook: `Genki | Minna no Nihongo`
- edition: string
- volume: string
- lesson: string
- section?: string
- verificationSourceId: string
- status: `verified | needs_review`

### examples
- id: string (PK)
- lexemeId: string (indexed)
- japanese: string
- reading?: string
- english: string
- sourceId: string
- author?: string
- license: string
- attribution: string

### sources
- id: string (PK)
- name: string
- url: string
- versionOrAccessDate: string
- license: string
- attributionText: string
- transformationNotes?: string

### reviewStates
- lexemeId: string (PK)
- status: `new | learning | review | known | suspended`
- dueAt: number
- intervalDays: number
- ease: number
- repetitions: number
- lapses: number
- lastReviewedAt?: number
- lastRating?: `again | hard | good | easy`

### reviewLogs
- id: string (PK)
- lexemeId: string (indexed)
- reviewedAt: number
- rating: `again | hard | good | easy`
- direction: `ja-en | en-ja`
- previousDueAt: number
- nextDueAt: number

### settings
- key: string (PK)
- value: unknown

### datasetMeta
- key: string (PK)
- value: string

## Index guidance
Index lexeme recommendedLevel, forms lexemeId/text, readings lexemeId/text, senses lexemeId, assignments lexemeId/level/sourceId, mappings lexemeId/textbook, examples lexemeId, reviewStates dueAt/status, reviewLogs lexemeId/reviewedAt.

## Important rules
- A vocabulary word can have multiple forms, readings and senses.
- Level assignments are source-specific and must not be flattened.
- Textbook lesson mapping must include edition and verification source.
- Review state is per lexeme, while review log records each attempt and direction.
- Metadata updates must never reset review history.
