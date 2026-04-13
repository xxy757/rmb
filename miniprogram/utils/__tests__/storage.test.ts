import { setStorage, getStorage, removeStorage, clearAllStorage, getStorageSize } from '../storage'

describe('Storage Utils', () => {
  let storage: Record<string, any>

  beforeEach(() => {
    storage = {}
    ;(global as any).wx = {
      setStorageSync: jest.fn((key: string, value: any) => { storage[key] = value }),
      getStorageSync: jest.fn((key: string) => storage[key] || ''),
      removeStorageSync: jest.fn((key: string) => { delete storage[key] }),
      getStorageInfoSync: jest.fn(() => ({ keys: Object.keys(storage) })),
    }
  })

  describe('setStorage', () => {
    it('should store value with rmb_ prefix', () => {
      setStorage('test_key', { name: 'test' })
      expect(storage['rmb_test_key']).toBeTruthy()
    })

    it('should serialize object to JSON', () => {
      setStorage('obj', { a: 1 })
      expect(typeof storage['rmb_obj']).toBe('string')
    })
  })

  describe('getStorage', () => {
    it('should retrieve and deserialize value', () => {
      storage['rmb_key'] = JSON.stringify({ value: 'hello' })
      const result = getStorage('key')
      expect(result).toEqual({ value: 'hello' })
    })

    it('should return default value for missing key', () => {
      const result = getStorage('nonexistent', 'default')
      expect(result).toBe('default')
    })
  })

  describe('removeStorage', () => {
    it('should remove value with rmb_ prefix', () => {
      storage['rmb_key'] = 'value'
      removeStorage('key')
      expect(storage['rmb_key']).toBeUndefined()
    })
  })

  describe('clearAllStorage', () => {
    it('should only clear rmb_ prefixed keys', () => {
      storage['rmb_key1'] = 'val1'
      storage['rmb_key2'] = 'val2'
      storage['other_key'] = 'val3'
      clearAllStorage()
      expect(storage['rmb_key1']).toBeUndefined()
      expect(storage['rmb_key2']).toBeUndefined()
      expect(storage['other_key']).toBe('val3')
    })
  })

  describe('getStorageSize', () => {
    it('should count rmb_ prefixed keys', () => {
      storage['rmb_a'] = '1'
      storage['rmb_b'] = '2'
      storage['other'] = '3'
      expect(getStorageSize()).toBe(2)
    })
  })
})