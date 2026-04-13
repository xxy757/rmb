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
      })),
      add: jest.fn(({ data }: any) => {
        const id = 'mock_id_' + ++mockIdCounter
        const record = { _id: id, ...data }
        mockStore.push(record)
        return Promise.resolve({ _id: id })
      }),
      where: jest.fn(() => chainable),
      orderBy: jest.fn(() => chainable),
      get: jest.fn(() => Promise.resolve({ data: [...mockStore] })),
    })),
    command: {
      eq: jest.fn((v) => v),
      in: jest.fn((val) => ({ _in: val })),
    },
  }

  ;(global as any).wx = {
    cloud: {
      database: jest.fn(() => mockDb),
    },
  }
})

import { CategoryDAO } from '../category-dao'

describe('CategoryDAO', () => {
  describe('listByUser', () => {
    it('should return user and system categories', async () => {
      mockStore.push(
        { _id: 'c1', userId: 'u1', name: 'Food', type: 'expense' },
        { _id: 'c2', userId: 'system', name: 'Transport', type: 'expense' }
      )
      const dao = new CategoryDAO()
      const result = await dao.listByUser('u1')
      expect(result.length).toBeGreaterThan(0)
    })

    it('should return empty array when no categories', async () => {
      const dao = new CategoryDAO()
      const result = await dao.listByUser('u1')
      expect(result).toEqual([])
    })
  })

  describe('initDefaultCategories', () => {
    it('should create default categories', async () => {
      const dao = new CategoryDAO()
      await dao.initDefaultCategories('u1')
      expect(mockStore.length).toBeGreaterThan(0)
    })
  })

  describe('updateSortOrder', () => {
    it('should update sort order for categories', async () => {
      mockStore.push({ _id: 'c1', sortOrder: 0 }, { _id: 'c2', sortOrder: 1 })
      const dao = new CategoryDAO()
      await dao.updateSortOrder('u1', ['c2', 'c1'])
      expect(mockStore[0].sortOrder).toBe(1)
      expect(mockStore[1].sortOrder).toBe(0)
    })
  })
})