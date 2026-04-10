import { CategoryService } from '../category'

jest.mock('../../dao/category-dao', () => {
  const store = new Map()
  return {
    categoryDAO: {
      listByUser: jest.fn((userId, type) =>
        Promise.resolve(
          Array.from(store.values()).filter(c => {
            if (c.userId !== userId && c.userId !== 'system') return false
            if (type && c.type !== type) return false
            return true
          })
        )
      ),
      add: jest.fn((data) => {
        const id = `cat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
        store.set(id, { _id: id, ...data })
        return Promise.resolve(id)
      }),
      findById: jest.fn((id) => Promise.resolve(store.get(id) || null)),
      update: jest.fn((id, data) => {
        const existing = store.get(id)
        if (existing) {
          store.set(id, { ...existing, ...data })
          return Promise.resolve(true)
        }
        return Promise.resolve(false)
      }),
      remove: jest.fn((id) => {
        store.delete(id)
        return Promise.resolve(true)
      }),
      updateSortOrder: jest.fn(() => Promise.resolve()),
      initDefaultCategories: jest.fn(() => Promise.resolve()),
    },
    _store: store,
  }
})

const service = new CategoryService()

function getStore() {
  return require('../../dao/category-dao')._store
}

beforeEach(() => {
  getStore().clear()
  jest.clearAllMocks()
})

describe('CategoryService - getCategories', () => {
  test('获取用户所有分类', async () => {
    const store = getStore()
    store.set('c1', { _id: 'c1', userId: 'user1', name: '餐饮', type: 'expense' })
    store.set('c2', { _id: 'c2', userId: 'user1', name: '工资', type: 'income' })

    const result = await service.getCategories('user1')
    expect(result.length).toBe(2)
  })

  test('按类型筛选', async () => {
    const store = getStore()
    store.set('c1', { _id: 'c1', userId: 'user1', name: '餐饮', type: 'expense' })
    store.set('c2', { _id: 'c2', userId: 'user1', name: '工资', type: 'income' })

    const result = await service.getCategories('user1', 'expense')
    expect(result.length).toBe(1)
    expect(result[0].type).toBe('expense')
  })

  test('不包含其他用户分类', async () => {
    const store = getStore()
    store.set('c1', { _id: 'c1', userId: 'user1', name: '餐饮', type: 'expense' })
    store.set('c2', { _id: 'c2', userId: 'user2', name: '交通', type: 'expense' })

    const result = await service.getCategories('user1')
    expect(result.length).toBe(1)
  })
})

describe('CategoryService - addCategory', () => {
  test('添加分类成功', async () => {
    const id = await service.addCategory('user1', {
      name: '咖啡',
      icon: '☕',
      type: 'expense',
      scope: 'personal',
    })
    expect(id).toBeTruthy()
  })

  test('添加的分类标记为非默认', async () => {
    await service.addCategory('user1', {
      name: '咖啡',
      icon: '☕',
      type: 'expense',
      scope: 'personal',
    })
    const { categoryDAO } = require('../../dao/category-dao')
    const call = categoryDAO.add.mock.calls[0][0]
    expect(call.isDefault).toBe(false)
    expect(call.userId).toBe('user1')
  })
})

describe('CategoryService - updateCategory', () => {
  test('更新分类成功', async () => {
    const store = getStore()
    store.set('c1', { _id: 'c1', userId: 'user1', name: '餐饮', isDefault: false })

    await service.updateCategory('user1', 'c1', { name: '美食' })
    const { categoryDAO } = require('../../dao/category-dao')
    expect(categoryDAO.update).toHaveBeenCalledWith('c1', { name: '美食' })
  })

  test('分类不存在时抛出异常', async () => {
    await expect(service.updateCategory('user1', 'nonexist', { name: 'test' }))
      .rejects.toThrow('分类不存在')
  })

  test('默认分类不可修改', async () => {
    const store = getStore()
    store.set('c1', { _id: 'c1', userId: 'user1', name: '餐饮', isDefault: true })

    await expect(service.updateCategory('user1', 'c1', { name: 'test' }))
      .rejects.toThrow('默认分类不可修改')
  })

  test('无权修改他人分类', async () => {
    const store = getStore()
    store.set('c1', { _id: 'c1', userId: 'user2', name: '餐饮', isDefault: false })

    await expect(service.updateCategory('user1', 'c1', { name: 'test' }))
      .rejects.toThrow('无权修改此分类')
  })
})

describe('CategoryService - deleteCategory', () => {
  test('删除分类成功', async () => {
    const store = getStore()
    store.set('c1', { _id: 'c1', userId: 'user1', name: '餐饮', isDefault: false })

    await service.deleteCategory('user1', 'c1')
    const { categoryDAO } = require('../../dao/category-dao')
    expect(categoryDAO.remove).toHaveBeenCalledWith('c1')
  })

  test('分类不存在时抛出异常', async () => {
    await expect(service.deleteCategory('user1', 'nonexist'))
      .rejects.toThrow('分类不存在')
  })

  test('默认分类不可删除', async () => {
    const store = getStore()
    store.set('c1', { _id: 'c1', userId: 'user1', name: '餐饮', isDefault: true })

    await expect(service.deleteCategory('user1', 'c1'))
      .rejects.toThrow('默认分类不可删除')
  })

  test('无权删除他人分类', async () => {
    const store = getStore()
    store.set('c1', { _id: 'c1', userId: 'user2', name: '餐饮', isDefault: false })

    await expect(service.deleteCategory('user1', 'c1'))
      .rejects.toThrow('无权删除此分类')
  })
})

describe('CategoryService - updateSortOrder', () => {
  test('调用 DAO 更新排序', async () => {
    await service.updateSortOrder('user1', ['c1', 'c2', 'c3'])
    const { categoryDAO } = require('../../dao/category-dao')
    expect(categoryDAO.updateSortOrder).toHaveBeenCalledWith('user1', ['c1', 'c2', 'c3'])
  })
})

describe('CategoryService - initDefaultCategories', () => {
  test('调用 DAO 初始化默认分类', async () => {
    await service.initDefaultCategories('user1')
    const { categoryDAO } = require('../../dao/category-dao')
    expect(categoryDAO.initDefaultCategories).toHaveBeenCalledWith('user1')
  })
})
