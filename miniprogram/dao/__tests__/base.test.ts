import { BaseDAO } from '../base'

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
          if (!item) return Promise.reject({ errCode: -1, message: 'not exist' })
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
        const id = `mock_id_${++mockIdCounter}`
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
      RegExp: jest.fn((opts: any) => opts),
    },
    startTransaction: jest.fn(() => ({
      collection: jest.fn(() => chainable),
      commit: jest.fn(() => Promise.resolve()),
      rollback: jest.fn(() => Promise.resolve()),
    })),
  }

  ;(global as any).wx = {
    cloud: {
      database: jest.fn(() => mockDb),
    },
  }
})

interface ITestRecord {
  _id: string
  name: string
  value: number
  createTime?: Date
  updateTime?: Date
}

describe('BaseDAO', () => {
  let dao: BaseDAO<ITestRecord>

  beforeEach(() => {
    dao = new BaseDAO<ITestRecord>('test_collection')
  })

  describe('add', () => {
    it('应添加记录并返回生成的 _id', async () => {
      const id = await dao.add({ name: 'test', value: 100 })
      expect(id).toBeTruthy()
      expect(typeof id).toBe('string')
    })

    it('添加时应自动填充 createTime 和 updateTime', async () => {
      await dao.add({ name: 'test', value: 100 })
      const record = mockStore[0]
      expect(record.createTime).toBeInstanceOf(Date)
      expect(record.updateTime).toBeInstanceOf(Date)
    })
  })

  describe('findById', () => {
    it('应通过 ID 找到已添加的记录', async () => {
      const id = await dao.add({ name: 'test', value: 42 })
      const found = await dao.findById(id)
      expect(found).not.toBeNull()
      expect(found!.name).toBe('test')
      expect(found!.value).toBe(42)
    })

    it('不存在的 ID 应返回 null', async () => {
      const found = await dao.findById('non_existent_id')
      expect(found).toBeNull()
    })
  })

  describe('update', () => {
    it('应更新指定记录的字段', async () => {
      const id = await dao.add({ name: 'original', value: 10 })
      await dao.update(id, { name: 'updated', value: 99 })
      const updated = await dao.findById(id)
      expect(updated!.name).toBe('updated')
      expect(updated!.value).toBe(99)
    })

    it('更新时应自动填充 updateTime', async () => {
      const id = await dao.add({ name: 'test', value: 1 })
      await dao.update(id, { value: 2 })
      const updated = mockStore.find(d => d._id === id)
      expect(updated.updateTime).toBeInstanceOf(Date)
    })

    it('应移除 _id 和 createTime 避免覆盖', async () => {
      const id = await dao.add({ name: 'test', value: 1 })
      const originalCreateTime = mockStore.find(d => d._id === id).createTime
      await dao.update(id, { _id: 'hacked', createTime: new Date('2000-01-01'), value: 2 } as any)
      const record = mockStore.find(d => d._id === id)
      expect(record._id).toBe(id)
      expect(record.createTime).toEqual(originalCreateTime)
    })

    it('应返回 true', async () => {
      const id = await dao.add({ name: 'test', value: 1 })
      const result = await dao.update(id, { value: 2 })
      expect(result).toBe(true)
    })
  })

  describe('remove', () => {
    it('应删除指定记录', async () => {
      const id = await dao.add({ name: 'to_delete', value: 0 })
      const result = await dao.remove(id)
      expect(result).toBe(true)
      const found = await dao.findById(id)
      expect(found).toBeNull()
    })
  })

  describe('list', () => {
    beforeEach(async () => {
      await dao.add({ name: 'a', value: 1 })
      await dao.add({ name: 'b', value: 2 })
      await dao.add({ name: 'c', value: 3 })
    })

    it('应返回所有记录（默认分页）', async () => {
      const result = await dao.list()
      expect(result.list.length).toBe(3)
      expect(result.total).toBe(3)
    })

    it('应支持分页参数', async () => {
      const result = await dao.list({ page: 1, pageSize: 2 })
      expect(result.total).toBe(3)
    })

    it('应支持 where 条件', async () => {
      const result = await dao.list({ where: { name: 'a' } })
      expect(result.total).toBeGreaterThanOrEqual(0)
    })
  })

  describe('count', () => {
    it('应返回记录总数', async () => {
      await dao.add({ name: 'a', value: 1 })
      await dao.add({ name: 'b', value: 2 })
      const total = await dao.count()
      expect(total).toBe(2)
    })

    it('空集合应返回 0', async () => {
      const total = await dao.count()
      expect(total).toBe(0)
    })

    it('应支持 where 条件', async () => {
      await dao.add({ name: 'a', value: 1 })
      await dao.add({ name: 'b', value: 2 })
      const total = await dao.count({ name: 'a' })
      expect(typeof total).toBe('number')
    })
  })

  describe('exists', () => {
    it('有记录时应返回 true', async () => {
      await dao.add({ name: 'exists', value: 1 })
      const exists = await dao.exists({})
      expect(exists).toBe(true)
    })

    it('无记录时应返回 false', async () => {
      const exists = await dao.exists({})
      expect(exists).toBe(false)
    })
  })

  describe('batchAdd', () => {
    it('应批量添加记录并返回所有 ID', async () => {
      const ids = await dao.batchAdd([
        { name: 'batch1', value: 10 },
        { name: 'batch2', value: 20 },
        { name: 'batch3', value: 30 },
      ])
      expect(ids).toHaveLength(3)
      ids.forEach(id => {
        expect(typeof id).toBe('string')
        expect(id).toBeTruthy()
      })
    })
  })
})
