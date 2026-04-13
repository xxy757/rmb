import { simpleHash } from '../crypto'

describe('Crypto Utils', () => {
  describe('simpleHash', () => {
    it('should return 8 character hex string', () => {
      const result = simpleHash('test')
      expect(result).toMatch(/^[0-9a-f]{8}$/)
    })

    it('should return same hash for same input', () => {
      const hash1 = simpleHash('hello')
      const hash2 = simpleHash('hello')
      expect(hash1).toBe(hash2)
    })

    it('should return different hash for different input', () => {
      const hash1 = simpleHash('hello')
      const hash2 = simpleHash('world')
      expect(hash1).not.toBe(hash2)
    })

    it('should handle empty string', () => {
      const result = simpleHash('')
      expect(result).toMatch(/^[0-9a-f]{8}$/)
    })
  })
})