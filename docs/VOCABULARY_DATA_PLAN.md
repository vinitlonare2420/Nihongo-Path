# Vocabulary Data Plan — N5 + N4 + Genki + Minna no Nihongo

## 1. Accuracy statement
JLPT does not publish a definitive exhaustive vocabulary list for N5 or N4. Nihongo Path must describe its content as a **curated, cross-referenced N5/N4 study collection**, not an official complete syllabus. Lists differ by publisher and learning resource.

## 2. Data model principles
Keep these concepts separate:
- **Lexeme:** underlying vocabulary item.
- **Written form:** kanji/kana spelling variant.
- **Reading:** kana pronunciation, with source attribution.
- **Sense:** English meaning, part of speech, usage notes.
- **Level assignment:** N5/N4 claim from a specific source.
- **Recommended level:** app editorial recommendation, with rationale and reviewer.
- **Textbook mapping:** exact textbook, edition, volume, lesson and section, only if verified.
- **Example:** sentence, translation, source, author and license.
- **Audio:** asset URL/file, speaker/source and license.

Do not merge two entries solely because their English gloss is similar. Homographs with distinct senses may share a lexeme or be represented as separate senses according to the dictionary source.

## 3. Coverage approach
Combine:
1. Reputable JLPT learner vocabulary lists for N5 and N4.
2. A Japanese-English dictionary source for readings and senses.
3. Genki vocabulary mapping.
4. Minna no Nihongo vocabulary mapping.
5. Editorial review to resolve duplicates, variant spellings and level disagreements.

Maintain source-specific assignments. If one reference tags a word N5 and another N4, keep both claims and mark the app's recommended level separately.

## 4. Source and licensing policy
Potential sources to evaluate before importing:
- JMdict/EDRDG: dictionary readings and meanings. Review the current license and attribution/ShareAlike requirements before distributing adapted data.
- Tatoeba: examples may have different contributor licenses; store attribution and license per sentence and exclude records whose terms are unsuitable.
- Publicly shared learner lists: verify the original source, license, completeness and update date. Do not assume that a publicly downloadable spreadsheet is free to redistribute.
- Genki and Minna no Nihongo: textbook contents are copyrighted. Do not scrape or reproduce their full vocabulary lists, example sentences, page layouts or proprietary content without permission. The app may provide user-facing textbook organization/mapping only where legally sourced and verified. Do not invent lesson mappings.
- Audio: use only audio with a clear redistribution license or record original audio with permission.

For every source, record: source name, URL, version/date accessed, license, attribution text, transformation notes and fields derived from it.

## 5. Import workflow
1. Obtain source file and review license.
2. Save unmodified original in a private source archive (not necessarily shipped).
3. Write a source-specific parser.
4. Normalize Unicode to NFC; preserve original form.
5. Map to canonical lexeme/form/reading/sense records.
6. Create source-specific level assignments.
7. Add verified textbook mappings.
8. Run duplicate and conflict reports.
9. Validate required fields and license metadata.
10. Human-review uncertain entries.
11. Generate a versioned release dataset with provenance.
12. Publish source acknowledgements and change log.

## 6. Data quality statuses
- `verified`: fields checked against an acceptable source.
- `needs_review`: conflict or uncertain mapping.
- `unverified`: imported but not reviewed; do not expose as confirmed content.
- `rejected`: unsuitable source/license or invalid record.

## 7. Required vocabulary fields
- Stable ID
- Primary written form
- At least one reading where applicable
- At least one English sense
- Part of speech where available
- Source provenance
- License metadata for redistributed content
- Source-specific level assignment if the word is included in a level list
- Editorial recommended level only after review

## 8. User-facing coverage language
Use:
> “Curated N5/N4 vocabulary, cross-referenced with multiple learning resources. JLPT does not publish an exhaustive official word list.”

Do not display an exact total until the dataset is imported, deduplicated, reviewed and counted. Show counts by data status and level, and distinguish unique words from senses/forms.
