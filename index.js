const fs = require('fs').promises
const fsSync = require('fs')
const path = require('path')

const [userPath] = process.argv.slice(2)

// Load books data from JSON file.
// This is done synchronously because it's a one-time setup operation
// and the data is required for the rest of the script to run.
const books = JSON.parse(
  fsSync.readFileSync(path.join(__dirname, 'data/books.json'), 'utf8'),
)

// this works because references always look like this "Gen 1 2"
const createWikilinkName = (name) => {
  const [book, chapter, verse] = name.split(' ')
  return `${books[book]} ${chapter}:${verse}`
}

//filenames don't support ":" that's why we put " " instead
const createFileName = (name) => {
  const [book, chapter, verse] = name.split(' ')
  return `${books[book]} ${chapter} ${verse}`
}

const getBook = (name) => {
  const [book] = name.split(' ')
  return books[book]
}

const getChapter = (name) => {
  const [, chapter] = name.split(' ')
  return `Chapter ${chapter}`
}

const references = path.resolve(process.cwd(), 'refs')
const markdownPath = path.resolve(
  process.cwd(),
  userPath || 'KJV_CrossReferenced',
)

const generateBibleCrossReferences = async ({
  fs,
  path,
  bible,
  refFiles,
  references,
  markdownPath,
}) => {
  const processingPromises = refFiles.map(async (file) => {
    const refPath = path.join(references, file)
    const refData = await fs.readFile(refPath, 'utf8')
    const refJson = JSON.parse(refData)

    const versePromises = Object.values(refJson).map(async (ref) => {
      const wikilinkName = createWikilinkName(ref.v)
      const fileName = createFileName(ref.v)
      const book = getBook(ref.v)
      const chapter = getChapter(ref.v)
      const verse = bible[wikilinkName]

      if (!verse) {
        console.warn(
          `Warning: Verse not found for reference: ${wikilinkName}`,
        )
        return
      }

      const chapterFolder = path.resolve(markdownPath, book, chapter)
      await fs.mkdir(chapterFolder, { recursive: true })

      const wikiLinks = Object.values(ref.r || {}).reduce(
        (md, refName) =>
          md.concat(
            `[[${createFileName(refName)}|${createWikilinkName(refName)}]]\n`,
          ),
        '',
      )

      const md = `"${verse}"\n\nReferences:\n${wikiLinks}\n`
      const filePath = path.resolve(chapterFolder, `${fileName}.md`)
      await fs.writeFile(filePath, md)
    })

    await Promise.all(versePromises)
  })

  await Promise.all(processingPromises)
}

const main = async () => {
  try {
    const bibleData = await fs.readFile('./kjv.json', 'utf8')
    const bible = JSON.parse(bibleData)
    const refFiles = await fs.readdir(references)

    await generateBibleCrossReferences({
      fs,
      path,
      bible,
      refFiles,
      references,
      markdownPath,
    })

    console.log('Bible cross-references generated successfully!')
  } catch (error) {
    console.error('An error occurred during processing:', error)
    process.exit(1)
  }
}

if (require.main === module) {
  main()
}

module.exports = {
  createWikilinkName,
  createFileName,
  getBook,
  getChapter,
  generateBibleCrossReferences,
}
