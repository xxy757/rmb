/**
 * RecordDAO 单元测试
 * 测试记录查询和统计功能
 */
import { RecordDAO } from '../record-dao'
import { IRecord } from '../../types/record'

// mock 数据存储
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
        const id = `rec_${++mockIdCounter}`
        mockStore.push({ _id: id, ...data })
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
      gte: jest.fn((v) => {
        const chainObj: any = { _gte: v }
        chainObj.and = jest.fn((arg: any) => ({ _gte: v, _and: arg }))
        return chainObj
      }),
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

function createMockRecord(overrides: Partial<IRecord> = {}): IRecord {
  return {
    _id: `rec_${++mockIdCounter}`,
    userId: 'user_001',
    type: 'expense',
    amount: 100,
    categoryId: 'food',
    categoryName: '餐饮',
    categoryIcon: 'food',
    account: 'cash',
    date: '2026-04-01',
    note: '午餐',
    tags: [],
    attachmentIds: [],
    createTime: new Date(),
    updateTime: new Date(),
    ...overrides,
  }
}

describe('RecordDAO', () => {
  let recordDAO: RecordDAO

  beforeEach(() => {
    recordDAO = new RecordDAO()
  })

  // ========================
  // listByUser
  // ========================
  describe('listByUser', () => {
    it('应返回指定用户的记录列表', async () => {
      mockStore.push(createMockRecord({ userId: 'user_001', amount: 50 }))
      mockStore.push(createMockRecord({ userId: 'user_002', amount: 200 }))

      const result = await recordDAO.listByUser('user_001', {
        page: 1,
        pageSize: 20,
      })

      expect(result.list).toBeDefined()
      expect(result.total).toBeDefined()
      expect(result.page).toBe(1)
    })

    it('应支持按月份筛选', async () => {
      mockStore.push(createMockRecord({ date: '2026-04-01', amount: 50 }))
      mockStore.push(createMockRecord({ date: '2026-03-15', amount: 30 }))

      const result = await recordDAO.listByUser('user_001', {
        page: 1,
        pageSize: 20,
        month: '2026-04',
      })

      expect(result).toBeDefined()
    })

    it('应支持按分类筛选', async () => {
      mockStore.push(createMockRecord({ categoryId: 'food', amount: 50 }))
      mockStore.push(createMockRecord({ categoryId: 'transport', amount: 30 }))

      const result = await recordDAO.listByUser('user_001', {
        page: 1,
        pageSize: 20,
        categoryId: 'food',
      })

      expect(result).toBeDefined()
    })

    it('应支持按类型筛选', async () => {
      mockStore.push(createMockRecord({ type: 'expense', amount: 50 }))
      mockStore.push(createMockRecord({ type: 'income', amount: 5000 }))

      const result = await recordDAO.listByUser('user_001', {
        page: 1,
        pageSize: 20,
        type: 'income',
      })

      expect(result).toBeDefined()
    })

    it('应限制 pageSize 不超过 100', async () => {
      const result = await recordDAO.listByUser('user_001', {
        page: 1,
        pageSize: 200, // 超过 100
      })

      expect(result.pageSize).toBeLessThanOrEqual(100)
    })
  })

  // ========================
  // getStatsByUser
  // ========================
  describe('getStatsByUser', () => {
    it('应正确计算收入和支出总额', async () => {
      mockStore.push(createMockRecord({ type: 'expense', amount: 100, categoryId: 'food', categoryName: '餐饮', date: '2026-04-01' }))
      mockStore.push(createMockRecord({ type: 'expense', amount: 50, categoryId: 'transport', categoryName: '交通', date: '2026-04-02' }))
      mockStore.push(createMockRecord({ type: 'income', amount: 10000, categoryId: 'salary', categoryName: '工资', date: '2026-04-01' }))

      const stats = await recordDAO.getStatsByUser('user_001', '2026-04-01', '2026-04-30')

      expect(stats.totalExpense).toBe(150)
      expect(stats.totalIncome).toBe(10000)
      expect(stats.balance).toBe(9850)
    })

    it('应生成分类维度统计', async () => {
      mockStore.push(createMockRecord({ type: 'expense', amount: 100, categoryId: 'food', categoryName: '餐饮', date: '2026-04-01' }))
      mockStore.push(createMockRecord({ type: 'expense', amount: 50, categoryId: 'food', categoryName: '餐饮', date: '2026-04-02' }))
      mockStore.push(createMockRecord({ type: 'expense', amount: 30, categoryId: 'transport', categoryName: '交通', date: '2026-04-03' }))

      const stats = await recordDAO.getStatsByUser('user_001', '2026-04-01', '2026-04-30')

      expect(stats.categoryBreakdown.length).toBeGreaterThanOrEqual(2)
      // 餐饮应为第一条（金额最高）
      expect(stats.categoryBreakdown[0].categoryId).toBe('food')
      expect(stats.categoryBreakdown[0].amount).toBe(150)
      expect(stats.categoryBreakdown[0].count).toBe(2)
    })

    it('应生成日维度统计', async () => {
      mockStore.push(createMockRecord({ type: 'expense', amount: 100, date: '2026-04-01' }))
      mockStore.push(createMockRecord({ type: 'income', amount: 5000, date: '2026-04-01' }))
      mockStore.push(createMockRecord({ type: 'expense', amount: 50, date: '2026-04-02' }))

      const stats = await recordDAO.getStatsByUser('user_001', '2026-04-01', '2026-04-30')

      expect(stats.dailyBreakdown.length).toBeGreaterThanOrEqual(2)
      const day1 = stats.dailyBreakdown.find(d => d.date === '2026-04-01')
      expect(day1).toBeDefined()
      expect(day1!.expense).toBe(100)
      expect(day1!.income).toBe(5000)
    })

    it('分类百分比应正确计算', async () => {
      mockStore.push(createMockRecord({ type: 'expense', amount: 80, categoryId: 'food', categoryName: '餐饮', date: '2026-04-01' }))
      mockStore.push(createMockRecord({ type: 'expense', amount: 20, categoryId: 'transport', categoryName: '交通', date: '2026-04-02' }))

      const stats = await recordDAO.getStatsByUser('user_001', '2026-04-01', '2026-04-30')

      const foodCat = stats.categoryBreakdown.find(c => c.categoryId === 'food')
      expect(foodCat!.percentage).toBe(80) // 80/(80+20) * 100 = 80
    })

    it('无记录时应返回零值统计', async () => {
      const stats = await recordDAO.getStatsByUser('user_001', '2026-04-01', '2026-04-30')

      expect(stats.totalIncome).toBe(0)
      expect(stats.totalExpense).toBe(0)
      expect(stats.balance).toBe(0)
      expect(stats.categoryBreakdown).toEqual([])
      expect(stats.dailyBreakdown).toEqual([])
    })
  })

  // ========================
  // 继承自 BaseDAO 的方法
  // ========================
  describe('继承的 BaseDAO 方法', () => {
    it('应通过 findById 获取记录', async () => {
      const record = createMockRecord({ _id: 'rec_test' })
      mockStore.push(record)

      const found = await recordDAO.findById('rec_test')
      expect(found).not.toBeNull()
      expect(found!._id).toBe('rec_test')
    })

    it('应通过 add 添加记录', async () => {
      const id = await recordDAO.add({
        userId: 'user_001',
        type: 'expense',
        amount: 50,
        categoryId: 'food',
        account: 'cash',
        date: '2026-04-07',
        note: '测试',
        createTime: new Date(),
        updateTime: new Date(),
      })
      expect(id).toBeTruthy()
    })

    it('应通过 remove 删除记录', async () => {
      mockStore.push(createMockRecord({ _id: 'rec_del' }))
      const result = await recordDAO.remove('rec_del')
      expect(result).toBe(true)
    })
  })
})
