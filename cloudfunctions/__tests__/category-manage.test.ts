jest.mock('wx-server-sdk', () => {
  const categoriesStore: Record<string, any> = {}
  const recordsStore: Record<string, any> = {}

  const categoriesCollection: any = {
    doc: jest.fn((id: string) => ({
      get: jest.fn(() => {
        const data = categoriesStore[id]
        if (!data) return Promise.reject(new Error('not found'))
        return Promise.resolve({ data })
      }),
      update: jest.fn(({ data }: { data: any }) => {
        categoriesStore[id] = { ...categoriesStore[id], ...data }
        return Promise.resolve({ stats: { updated: 1 } })
      }),
      remove: jest.fn(() => {
        delete categoriesStore[id]
        return Promise.resolve({ stats: { removed: 1 } })
      }),
    })),
    add: jest.fn((data: any) => {
      const id = `cat_${Date.now()}`
      categoriesStore[id] = { _id: id, ...data.data }
      return Promise.resolve({ _id: id })
    }),
    where: jest.fn(() => categoriesCollection),
    orderBy: jest.fn(() => ({
      get: jest.fn(() => Promise.resolve({
        data: Object.values(categoriesStore),
      })),
    })),
    get: jest.fn(() => Promise.resolve({
      data: Object.values(categoriesStore),
    })),
  }

  const mockCollection: any = {
    doc: jest.fn((id: string) => ({
      get: jest.fn(() => {
        const data = recordsStore[id]
        if (!data) return Promise.reject(new Error('not found'))
        return Promise.resolve({ data })
      }),
      update: jest.fn(({ data }: { data: any }) => {
        recordsStore[id] = { ...recordsStore[id], ...data }
        return Promise.resolve({ stats: { updated: 1 } })
      }),
      remove: jest.fn(() => {
        delete recordsStore[id]
        return Promise.resolve({ stats: { removed: 1 } })
      }),
    })),
    add: jest.fn((data: any) => {
      const id = `rec_${Date.now()}`
      recordsStore[id] = { _id: id, ...data.data }
      return Promise.resolve({ _id: id })
    }),
    where: jest.fn(() => mockCollection),
    orderBy: jest.fn(() => mockCollection),
    skip: jest.fn(() => mockCollection),
    limit: jest.fn(() => ({
      get: jest.fn(() => Promise.resolve({
        data: Object.values(recordsStore),
      })),
    })),
    get: jest.fn(() => Promise.resolve({
      data: Object.values(recordsStore),
    })),
    count: jest.fn(() => Promise.resolve({ total: Object.keys(recordsStore).length })),
  }

  const mockCommand = {
    eq: jest.fn((v: any) => v),
    neq: jest.fn((v: any) => v),
    gte: jest.fn((v: any) => v),
    lte: jest.fn((v: any) => v),
    and: jest.fn((...args: any[]) => args),
    or: jest.fn((...args: any[]) => args),
    in: jest.fn((v: any) => v),
    RegExp: jest.fn((o: any) => o),
  }

  const mockCloud = {
    init: jest.fn(),
    DYNAMIC_CURRENT_ENV: 'mock-env',
    getWXContext: jest.fn(() => ({ OPENID: 'test_openid_001' })),
    database: jest.fn(() => ({
      collection: jest.fn((name: string) => {
        if (name === 'categories') return categoriesCollection
        return mockCollection
      }),
      command: mockCommand,
    })),
  }

  ;(mockCloud as any).__categoriesStore = categoriesStore
  ;(mockCloud as any).__recordsStore = recordsStore

  return mockCloud
}, { virtual: true })

function getCategoriesStore(): Record<string, any> {
  return require('wx-server-sdk').__categoriesStore
}

beforeEach(() => {
  const catStore = getCategoriesStore()
  Object.keys(catStore).forEach(k => delete catStore[k])
  jest.clearAllMocks()
})

describe('category_manage 云函数', () => {
  let handler: any

  beforeAll(() => {
    handler = require('../category_manage/index')
  })

  test('list 操作返回分类列表', async () => {
    const catStore = getCategoriesStore()
    catStore['c1'] = { _id: 'c1', name: '餐饮', type: 'expense', userId: 'test_openid_001' }

    const result = await handler.main({ action: 'list', type: 'expense' }, {})
    expect(result.code).toBe(0)
  })

  test('add 操作添加分类', async () => {
    const result = await handler.main({
      action: 'add',
      categoryData: { name: '咖啡', icon: '☕', type: 'expense' },
    }, {})
    expect(result.code).toBe(0)
    expect(result.data._id).toBeTruthy()
    expect(result.data.userId).toBe('test_openid_001')
    expect(result.data.isDefault).toBe(false)
  })

  test('add 缺少必填字段返回错误', async () => {
    const result = await handler.main({
      action: 'add',
      categoryData: { name: '咖啡' },
    }, {})
    expect(result.code).toBe(1001)
  })

  test('update 使用白名单字段过滤', async () => {
    const catStore = getCategoriesStore()
    catStore['c1'] = { _id: 'c1', userId: 'test_openid_001', isDefault: false, name: '旧名' }

    const result = await handler.main({
      action: 'update',
      categoryId: 'c1',
      categoryData: { name: '新名', userId: 'hacker', isDefault: true },
    }, {})
    expect(result.code).toBe(0)

    const updated = catStore['c1']
    expect(updated.name).toBe('新名')
    expect(updated.userId).toBe('test_openid_001')
    expect(updated.isDefault).toBe(false)
  })

  test('update 无权修改他人分类', async () => {
    const catStore = getCategoriesStore()
    catStore['c1'] = { _id: 'c1', userId: 'other_user', isDefault: false }

    const result = await handler.main({
      action: 'update',
      categoryId: 'c1',
      categoryData: { name: '新名' },
    }, {})
    expect(result.code).toBe(2001)
  })

  test('update 默认分类不可修改', async () => {
    const catStore = getCategoriesStore()
    catStore['c1'] = { _id: 'c1', userId: 'test_openid_001', isDefault: true }

    const result = await handler.main({
      action: 'update',
      categoryId: 'c1',
      categoryData: { name: '新名' },
    }, {})
    expect(result.code).toBe(1001)
  })

  test('sort 验证每个分类的所有权', async () => {
    const catStore = getCategoriesStore()
    catStore['c1'] = { _id: 'c1', userId: 'test_openid_001' }
    catStore['c2'] = { _id: 'c2', userId: 'other_user' }

    const result = await handler.main({
      action: 'sort',
      categoryIds: ['c1', 'c2'],
    }, {})
    expect(result.code).toBe(2001)
  })

  test('sort 所有分类属于自己时成功', async () => {
    const catStore = getCategoriesStore()
    catStore['c1'] = { _id: 'c1', userId: 'test_openid_001' }
    catStore['c2'] = { _id: 'c2', userId: 'test_openid_001' }

    const result = await handler.main({
      action: 'sort',
      categoryIds: ['c1', 'c2'],
    }, {})
    expect(result.code).toBe(0)
  })

  test('delete 成功删除非默认分类', async () => {
    const catStore = getCategoriesStore()
    catStore['c1'] = { _id: 'c1', userId: 'test_openid_001', isDefault: false }

    const result = await handler.main({
      action: 'delete',
      categoryId: 'c1',
    }, {})
    expect(result.code).toBe(0)
    expect(catStore['c1']).toBeUndefined()
  })

  test('delete 默认分类不可删除', async () => {
    const catStore = getCategoriesStore()
    catStore['c1'] = { _id: 'c1', userId: 'test_openid_001', isDefault: true }

    const result = await handler.main({
      action: 'delete',
      categoryId: 'c1',
    }, {})
    expect(result.code).toBe(1001)
  })

  test('delete 无权删除他人分类', async () => {
    const catStore = getCategoriesStore()
    catStore['c1'] = { _id: 'c1', userId: 'other_user', isDefault: false }

    const result = await handler.main({
      action: 'delete',
      categoryId: 'c1',
    }, {})
    expect(result.code).toBe(2001)
  })

  test('未知操作返回错误', async () => {
    const result = await handler.main({ action: 'unknown' }, {})
    expect(result.code).toBe(1001)
  })
})
