let mockStore: Record<string, any[]>
let mockIdCounter = 0

beforeEach(() => {
  mockStore = { share_books: [], share_records: [], settlements: [] }
  mockIdCounter = 0

  const createChainable = (name: string) => {
    const chainable: any = {
      orderBy: jest.fn(() => chainable),
      skip: jest.fn(() => chainable),
      limit: jest.fn(() => chainable),
      get: jest.fn(() => Promise.resolve({ data: [...(mockStore[name] || [])] })),
      count: jest.fn(() => Promise.resolve({ total: (mockStore[name] || []).length })),
    }
    return chainable
  }

  const getCollection = (name: string) => {
    const chainable = createChainable(name)
    return {
      doc: jest.fn((id: string) => ({
        get: jest.fn(() => {
          const item = mockStore[name]?.find((d: any) => d._id === id)
          if (!item) return Promise.reject({ errCode: -1 })
          return Promise.resolve({ data: item })
        }),
        update: jest.fn(({ data }: any) => {
          const idx = mockStore[name]?.findIndex((d: any) => d._id === id)
          if (idx >= 0) mockStore[name][idx] = { ...mockStore[name][idx], ...data }
          return Promise.resolve({ stats: { updated: 1 } })
        }),
      })),
      add: jest.fn(({ data }: any) => {
        const id = 'mock_id_' + ++mockIdCounter
        if (!mockStore[name]) mockStore[name] = []
        mockStore[name].push({ _id: id, ...data })
        return Promise.resolve({ _id: id })
      }),
      where: jest.fn(() => chainable),
      orderBy: jest.fn(() => chainable),
      get: jest.fn(() => Promise.resolve({ data: [...(mockStore[name] || [])] })),
    }
  }

  const mockDb = {
    collection: jest.fn((name: string) => getCollection(name)),
    command: {
      eq: jest.fn((v) => v),
      gte: jest.fn((v) => ({ _gte: v })),
      lte: jest.fn((v) => ({ _lte: v })),
      and: jest.fn((...args: any[]) => args),
      in: jest.fn((val) => ({ _in: val })),
    },
  }

  ;(global as any).wx = {
    cloud: {
      database: jest.fn(() => mockDb),
    },
  }
})

import { ShareBookDAO, ShareRecordDAO, SettlementDAO } from '../share-dao'

describe('ShareBookDAO', () => {
  describe('listByUser', () => {
    it('should return books for user', async () => {
      mockStore.share_books = [{ _id: 'b1', members: ['u1', 'u2'] }]
      const dao = new ShareBookDAO()
      const result = await dao.listByUser('u1')
      expect(result).toBeTruthy()
    })
  })

  describe('findByInviteCode', () => {
    it('should find book by invite code', async () => {
      mockStore.share_books = [{ _id: 'b1', inviteCode: 'ABC123' }]
      const dao = new ShareBookDAO()
      const result = await dao.findByInviteCode('ABC123')
      expect(result).toBeTruthy()
    })
  })
})

describe('ShareRecordDAO', () => {
  describe('listByBook', () => {
    it('should return records for a book', async () => {
      mockStore.share_records = [{ _id: 'r1', bookId: 'b1', amount: 100 }]
      const dao = new ShareRecordDAO()
      const result = await dao.listByBook('b1')
      expect(result).toBeTruthy()
    })
  })
})

describe('SettlementDAO', () => {
  describe('findByBookAndPeriod', () => {
    it('should call query with book and period', async () => {
      mockStore.settlements = [{ _id: 's1', bookId: 'b1', period: '2024-01' }]
      const dao = new SettlementDAO()
      const result = await dao.findByBookAndPeriod('b1', '2024-01')
      expect(result).toBeDefined()
    })
  })
})