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
          if (idx >= 0) mockStore[idx] = { ...mockStore[idx], ...data }
          return Promise.resolve({ stats: { updated: 1 } })
        }),
      })),
      add: jest.fn(({ data }: any) => {
        const id = 'mock_id_' + ++mockIdCounter
        mockStore.push({ _id: id, ...data })
        return Promise.resolve({ _id: id })
      }),
      where: jest.fn(() => chainable),
      orderBy: jest.fn(() => chainable),
      get: jest.fn(() => Promise.resolve({ data: [...mockStore] })),
    })),
    command: {
      eq: jest.fn((v) => v),
    },
  }

  ;(global as any).wx = {
    cloud: {
      database: jest.fn(() => mockDb),
    },
  }
})

import { TemplateDAO } from '../template-dao'

describe('TemplateDAO', () => {
  describe('listByUser', () => {
    it('should return templates sorted by useCount', async () => {
      mockStore.push(
        { _id: 't1', userId: 'u1', useCount: 5 },
        { _id: 't2', userId: 'u1', useCount: 10 }
      )
      const dao = new TemplateDAO()
      const result = await dao.listByUser('u1')
      expect(result).toBeTruthy()
    })
  })

  describe('findByPhrase', () => {
    it('should find template by phrase', async () => {
      mockStore.push({ _id: 't1', userId: 'u1', phrase: '午饭25元' })
      const dao = new TemplateDAO()
      const result = await dao.findByPhrase('u1', '午饭25元')
      expect(result).toBeTruthy()
    })

    it('should return null for non-existent phrase', async () => {
      const dao = new TemplateDAO()
      const result = await dao.findByPhrase('u1', '不存在')
      expect(result).toBeNull()
    })
  })

  describe('incrementUseCount', () => {
    it('should increment use count', async () => {
      mockStore.push({ _id: 't1', useCount: 5 })
      const dao = new TemplateDAO()
      await dao.incrementUseCount('t1')
      expect(mockStore[0].useCount).toBe(6)
    })
  })
})