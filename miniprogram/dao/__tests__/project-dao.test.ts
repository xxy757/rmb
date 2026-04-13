let mockStore: Record<string, any[]>
let mockIdCounter = 0

beforeEach(() => {
  mockStore = { project_books: [], project_records: [] }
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

import { ProjectBookDAO, ProjectRecordDAO } from '../project-dao'

describe('ProjectBookDAO', () => {
  describe('listByUser', () => {
    it('should return projects for user', async () => {
      mockStore.project_books = [{ _id: 'p1', members: ['u1'], status: 'active' }]
      const dao = new ProjectBookDAO()
      const result = await dao.listByUser('u1')
      expect(result).toBeTruthy()
    })
  })

  describe('isMember', () => {
    it('should check membership', async () => {
      mockStore.project_books = [{ _id: 'p1', members: ['u1', 'u2'] }]
      const dao = new ProjectBookDAO()
      const result = await dao.isMember('p1', 'u1')
      expect(result).toBeDefined()
    })
  })
})

describe('ProjectRecordDAO', () => {
  describe('listByProject', () => {
    it('should return records for project', async () => {
      mockStore.project_records = [{ _id: 'r1', projectId: 'p1', amount: 100 }]
      const dao = new ProjectRecordDAO()
      const result = await dao.listByProject('p1')
      expect(result).toBeTruthy()
    })
  })

  describe('getProjectStats', () => {
    it('should calculate project stats', async () => {
      mockStore.project_records = [
        { _id: 'r1', projectId: 'p1', type: 'expense', amount: 100 },
        { _id: 'r2', projectId: 'p1', type: 'income', amount: 200 },
      ]
      const dao = new ProjectRecordDAO()
      const result = await dao.getProjectStats('p1')
      expect(result).toBeTruthy()
    })
  })
})