import { RecordService } from '../record'
import { IRecord } from '../../types/record'

jest.mock('../../dao/record-dao', () => {
  const store = new Map<string, any>()
  let idCounter = 0
  const dao = {
    add: jest.fn((data: any) => {
      const id = `rec_${++idCounter}`
      const record = { _id: id, ...data }
      store.set(id, record)
      return Promise.resolve(id)
    }),
    findById: jest.fn((id: string) => Promise.resolve(store.get(id) || null)),
    update: jest.fn((id: string, data: any) => {
      const existing = store.get(id)
      if (existing) store.set(id, { ...existing, ...data })
      return Promise.resolve(true)
    }),
    remove: jest.fn((id: string) => { store.delete(id); return Promise.resolve(true) }),
    listByUser: jest.fn((userId: string, params: any) => {
      const records = Array.from(store.values()).filter(r => r.userId === userId)
      return Promise.resolve({ list: records, total: records.length, page: params.page || 1, pageSize: params.pageSize || 20 })
    }),
    getStatsByUser: jest.fn((userId: string) => {
      const records = Array.from(store.values()).filter(r => r.userId === userId)
      let totalIncome = 0, totalExpense = 0
      records.forEach(r => { if (r.type === 'income') totalIncome += r.amount; else totalExpense += r.amount })
      return Promise.resolve({ totalIncome, totalExpense, balance: totalIncome - totalExpense, categoryBreakdown: [], dailyBreakdown: [] })
    }),
  }
  return { recordDAO: dao, __store: store, __idCounter: idCounter }
})

jest.mock('../../utils/date', () => ({
  formatDate: jest.fn(() => '2026-04-07'),
}))

function getMockDAO() {
  return require('../../dao/record-dao').recordDAO
}

function getMockStore() {
  return require('../../dao/record-dao').__store as Map<string, IRecord>
}

describe('RecordService', () => {
  let service: RecordService

  beforeEach(() => {
    jest.clearAllMocks()
    getMockStore().clear()
    service = new RecordService()
  })

  describe('addRecord', () => {
    it('应成功添加一条有效记录', async () => {
      const id = await service.addRecord('user_001', {
        type: 'expense',
        amount: 35,
        categoryId: 'food',
        account: 'cash',
        date: '2026-04-07',
        note: '午餐',
      })

      expect(id).toBeTruthy()
      expect(getMockDAO().add).toHaveBeenCalledTimes(1)
    })

    it('无效金额应抛出错误', async () => {
      await expect(
        service.addRecord('user_001', {
          type: 'expense',
          amount: -10,
          categoryId: 'food',
        })
      ).rejects.toThrow('金额无效')
    })

    it('金额为 0 应抛出错误', async () => {
      await expect(
        service.addRecord('user_001', {
          type: 'expense',
          amount: 0,
          categoryId: 'food',
        })
      ).rejects.toThrow('金额无效')
    })

    it('无效收支类型应抛出错误', async () => {
      await expect(
        service.addRecord('user_001', {
          type: 'invalid' as any,
          amount: 100,
          categoryId: 'food',
        })
      ).rejects.toThrow('收支类型无效')
    })

    it('未提供日期时应使用当天日期', async () => {
      await service.addRecord('user_001', {
        type: 'expense',
        amount: 50,
        categoryId: 'food',
      })

      const addCall = getMockDAO().add.mock.calls[0][0]
      expect(addCall.date).toBe('2026-04-07')
    })

    it('未提供账户时应默认 cash', async () => {
      await service.addRecord('user_001', {
        type: 'expense',
        amount: 50,
        categoryId: 'food',
      })

      const addCall = getMockDAO().add.mock.calls[0][0]
      expect(addCall.account).toBe('cash')
    })

    it('应设置 userId', async () => {
      await service.addRecord('user_001', {
        type: 'expense',
        amount: 50,
        categoryId: 'food',
      })

      const addCall = getMockDAO().add.mock.calls[0][0]
      expect(addCall.userId).toBe('user_001')
    })

    it('备注应经过 sanitizeString 处理', async () => {
      await service.addRecord('user_001', {
        type: 'expense',
        amount: 50,
        categoryId: 'food',
        note: '  正常备注  ',
      })

      const addCall = getMockDAO().add.mock.calls[0][0]
      expect(addCall.note).toBe('正常备注')
    })
  })

  describe('updateRecord', () => {
    it('应成功更新已有记录', async () => {
      const id = await service.addRecord('user_001', {
        type: 'expense',
        amount: 50,
        categoryId: 'food',
      })

      const result = await service.updateRecord('user_001', {
        recordId: id,
        amount: 80,
      })

      expect(result).toBe(true)
      expect(getMockDAO().update).toHaveBeenCalledWith(id, expect.objectContaining({ amount: 80 }))
    })

    it('记录不存在应抛出错误', async () => {
      getMockDAO().findById.mockResolvedValueOnce(null)

      await expect(
        service.updateRecord('user_001', {
          recordId: 'nonexistent',
          amount: 100,
        })
      ).rejects.toThrow('记录不存在')
    })

    it('无权修改他人记录应抛出错误', async () => {
      getMockStore().set('rec_other', {
        _id: 'rec_other',
        userId: 'user_002',
        type: 'expense',
        amount: 100,
        categoryId: 'food',
        account: 'cash',
        date: '2026-04-07',
        note: '',
        tags: [],
        attachmentIds: [],
        createTime: new Date(),
        updateTime: new Date(),
      })

      await expect(
        service.updateRecord('user_001', {
          recordId: 'rec_other',
          amount: 200,
        })
      ).rejects.toThrow('无权修改此记录')
    })

    it('更新金额为无效值应抛出错误', async () => {
      getMockStore().set('rec_test', {
        _id: 'rec_test',
        userId: 'user_001',
        type: 'expense',
        amount: 100,
        categoryId: 'food',
        account: 'cash',
        date: '2026-04-07',
        note: '',
        tags: [],
        attachmentIds: [],
        createTime: new Date(),
        updateTime: new Date(),
      })

      await expect(
        service.updateRecord('user_001', {
          recordId: 'rec_test',
          amount: -50,
        })
      ).rejects.toThrow('金额无效')
    })

    it('更新类型为无效值应抛出错误', async () => {
      getMockStore().set('rec_test', {
        _id: 'rec_test',
        userId: 'user_001',
        type: 'expense',
        amount: 100,
        categoryId: 'food',
        account: 'cash',
        date: '2026-04-07',
        note: '',
        tags: [],
        attachmentIds: [],
        createTime: new Date(),
        updateTime: new Date(),
      })

      await expect(
        service.updateRecord('user_001', {
          recordId: 'rec_test',
          type: 'invalid' as any,
        })
      ).rejects.toThrow('收支类型无效')
    })

    it('更新日期为无效格式应抛出错误', async () => {
      getMockStore().set('rec_test', {
        _id: 'rec_test',
        userId: 'user_001',
        type: 'expense',
        amount: 100,
        categoryId: 'food',
        account: 'cash',
        date: '2026-04-07',
        note: '',
        tags: [],
        attachmentIds: [],
        createTime: new Date(),
        updateTime: new Date(),
      })

      await expect(
        service.updateRecord('user_001', {
          recordId: 'rec_test',
          date: 'invalid-date',
        })
      ).rejects.toThrow('日期格式无效')
    })

    it('部分更新应只修改指定字段', async () => {
      getMockStore().set('rec_test', {
        _id: 'rec_test',
        userId: 'user_001',
        type: 'expense',
        amount: 100,
        categoryId: 'food',
        account: 'cash',
        date: '2026-04-07',
        note: '原始备注',
        tags: [],
        attachmentIds: [],
        createTime: new Date(),
        updateTime: new Date(),
      })

      await service.updateRecord('user_001', {
        recordId: 'rec_test',
        amount: 200,
      })

      expect(getMockDAO().update).toHaveBeenCalledWith(
        'rec_test',
        expect.objectContaining({ amount: 200 })
      )
      const updateCall = getMockDAO().update.mock.calls[0][1] as any
      expect(updateCall.type).toBeUndefined()
      expect(updateCall.note).toBeUndefined()
    })
  })

  describe('deleteRecord', () => {
    it('应成功删除自己的记录', async () => {
      getMockStore().set('rec_del', {
        _id: 'rec_del',
        userId: 'user_001',
        type: 'expense',
        amount: 100,
        categoryId: 'food',
        account: 'cash',
        date: '2026-04-07',
        note: '',
        tags: [],
        attachmentIds: [],
        createTime: new Date(),
        updateTime: new Date(),
      })

      const result = await service.deleteRecord('user_001', 'rec_del')
      expect(result).toBe(true)
      expect(getMockDAO().remove).toHaveBeenCalledWith('rec_del')
    })

    it('记录不存在应抛出错误', async () => {
      getMockDAO().findById.mockResolvedValueOnce(null)

      await expect(
        service.deleteRecord('user_001', 'nonexistent')
      ).rejects.toThrow('记录不存在')
    })

    it('无权删除他人记录应抛出错误', async () => {
      getMockStore().set('rec_other', {
        _id: 'rec_other',
        userId: 'user_002',
        type: 'expense',
        amount: 100,
        categoryId: 'food',
        account: 'cash',
        date: '2026-04-07',
        note: '',
        tags: [],
        attachmentIds: [],
        createTime: new Date(),
        updateTime: new Date(),
      })

      await expect(
        service.deleteRecord('user_001', 'rec_other')
      ).rejects.toThrow('无权删除此记录')
    })
  })

  describe('listRecords', () => {
    it('应调用 DAO 的 listByUser 方法', async () => {
      const params = { page: 1, pageSize: 20 }
      await service.listRecords('user_001', params)

      expect(getMockDAO().listByUser).toHaveBeenCalledWith('user_001', params)
    })
  })

  describe('getStats', () => {
    it('应调用 DAO 的 getStatsByUser 方法', async () => {
      const params = {
        startDate: '2026-04-01',
        endDate: '2026-04-30',
        groupBy: 'day' as const,
      }
      await service.getStats('user_001', params)

      expect(getMockDAO().getStatsByUser).toHaveBeenCalledWith('user_001', '2026-04-01', '2026-04-30')
    })
  })
})
