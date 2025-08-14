const {
  createWikilinkName,
  createFileName,
  getBook,
  getChapter,
  generateBibleCrossReferences,
} = require('./index')
const path = require('path')

describe('Cross-reference script utility functions', () => {
  const testRef = 'GEN 1 1'

  describe('createWikilinkName', () => {
    it('should create a wikilink-compatible name with a colon', () => {
      expect(createWikilinkName(testRef)).toBe('Genesis 1:1')
    })
  })

  describe('createFileName', () => {
    it('should create a file-system-compatible name with spaces', () => {
      expect(createFileName(testRef)).toBe('Genesis 1 1')
    })
  })

  describe('getBook', () => {
    it('should extract the full book name', () => {
      expect(getBook(testRef)).toBe('Genesis')
    })
  })

  describe('getChapter', () => {
    it('should extract the chapter with a "Chapter" prefix', () => {
      expect(getChapter(testRef)).toBe('Chapter 1')
    })
  })
})

describe('generateBibleCrossReferences', () => {
  it('should process references and create markdown files', async () => {
    const mockFs = {
      readFile: jest.fn().mockResolvedValue(JSON.stringify({
        '1': { v: 'GEN 1 1', r: { '1': 'EXO 2 3' } },
      })),
      mkdir: jest.fn().mockResolvedValue(),
      writeFile: jest.fn().mockResolvedValue(),
    }

    const mockPath = {
      join: (...args) => path.join(...args),
      resolve: (...args) => path.resolve(...args),
    }

    const bible = {
      'Genesis 1:1': 'In the beginning God created the heaven and the earth.',
      'Exodus 2:3': 'And when she could not longer hide him, she took for him an ark of bulrushes, and daubed it with slime and with pitch, and put the child therein; and she laid it in the flags by the river\'s brink.',
    }
    const refFiles = ['1.json']
    const references = '/test/refs'
    const markdownPath = '/test/KJV_CrossReferenced'

    await generateBibleCrossReferences({
      fs: mockFs,
      path: mockPath,
      bible,
      refFiles,
      references,
      markdownPath,
    })

    expect(mockFs.readFile).toHaveBeenCalledWith('/test/refs/1.json', 'utf8')
    expect(mockFs.mkdir).toHaveBeenCalledWith('/test/KJV_CrossReferenced/Genesis/Chapter 1', { recursive: true })
    expect(mockFs.writeFile).toHaveBeenCalledWith(
      '/test/KJV_CrossReferenced/Genesis/Chapter 1/Genesis 1 1.md',
      '"In the beginning God created the heaven and the earth."\n\nReferences:\n[[Exodus 2 3|Exodus 2:3]]\n\n'
    )
  })
})
