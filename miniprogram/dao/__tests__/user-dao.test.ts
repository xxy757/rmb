let mockStore: any[] = []
let mockIdCounter = 0

beforeEach(() => {
  mockStore = []
  mockIdCounter = 0

  const chainable: any = {
    orderBy: jest.fn(() => chainable),
    skip: jest.fn(() => chainable),
    limit: jest.fn(() => chainable),
    get: jest.fn(() => Promise.resolve({ data: [...mockStore] })),
    count: jest.fn(() => Promise.resolve({ total: mockStore.length })),
  }

  const mockDb = {
    collection: jest.fn(() => ({
      doc: jest.fn((id: string) => ({
        get: jest.fn(() => {
          const item = mockStore.find(d => d._id === id)
          if (!item) return Promise.reject({ errCode: -1 })
          return Promise.resolve({ data: item })
        }),
        update: jest.fn(({ data }: any) => {
          const idx = mockStore.findIndex(d => d._id === id)
          if (idx >= 0) {
            const { _id, createTime, ...rest } = data
            mockStore[idx] = { ...mockStore[idx], ...rest }
          }
          return Promise.resolve({ stats: { updated: 1 } })
        }),
        remove: jest.fn(() => {
          mockStore = mockStore.filter(d => d._id !== id)
          return Promise.resolve({ stats: { removed: 1 } })
        }),
      })),
      add: jest.fn(({ data }: any) => {
        const id = 'mock_id_' + ++mockIdCounter
        const record = { _id: id, ...data }
        mockStore.push(record)
        return Promise.resolve({ _id: id })
      }),
      where: jest.fn(() => chainable),
      orderBy: jest.fn(() => chainable),
      skip: jest.fn(() => chainable),
      limit: jest.fn(() => chainable),
      get: jest.fn(() => Promise.resolve({ data: [...mockStore] })),
      count: jest.fn(() => Promise.resolve({ total: mockStore.length })),
    })),
    command: {
      eq: jest.fn((v) => v),
      gte: jest.fn((v) => ({ _gte: v })),
      lte: jest.fn((v) => ({ _lte: v })),
      and: jest.fn((...args: any[]) => args),
      or: jest.fn((...args: any[]) => args),
      in: jest.fn((val) => ({ _in: val })),
    },
  }

  ;(global as any).wx = {
    cloud: {
      database: jest.fn(() => mockDb),
    },
  }
})

import { UserDAO } from '../user-dao'

describe('UserDAO', () => {
  describe('findByOpenid', () => {
    it('should return user when found', async () => {
      const user = { _id: 'u1', openid: 'test_openid', nickname: 'Test' }
      mockStore.push(user)
      const dao = new UserDAO()
      const result = await dao.findByOpenid('test_openid')
      expect(result).toBeTruthy()
    })

    it('should return null when not found', async () => {
      const dao = new UserDAO()
      const result = await dao.findByOpenid('nonexistent')
      expect(result).toBeNull()
    })
  })

  describe('createUser', () => {
    it('should create new user and return id', async () => {
      const dao = new UserDAO()
      const id = await dao.createUser({ openid: 'new_openid', nickname: 'New', avatar: '' })
      expect(id).toBeTruthy()
      expect(mockStore.length).toBe(1)
    })
  })

  describe('updateProfile', () => {
    it('should update user profile', async () => {
      mockStore.push({ _id: 'u1', openid: 'o1', nickname: 'Old' })
      const dao = new UserDAO()
      await dao.updateProfile('u1', { nickname: 'New' })
      expect(mockStore[0].nickname).toBe('New')
    })
  })

  describe('updateSettings', () => {
    it('should merge settings', async () => {
      mockStore.push({ _id: 'u1', settings: { theme: 'light' as const, currency: 'CNY', offlineMode: false, budgetAlertEnabled: true, budgetAlertThreshold: 80 } })
      const dao = new UserDAO()
      await dao.updateSettings('u1', { budgetAlertThreshold: 90 })
      expect(mockStore[0].settings.budgetAlertThreshold).toBe(90)
    })
  })
})