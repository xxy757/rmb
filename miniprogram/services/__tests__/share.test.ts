import { ShareService } from '../share'
import { IShareBook, IShareRecord, ISettlementItem } from '../../types/share'

jest.mock('../../dao/share-dao', () => {
  const bookStore = new Map<string, any>()
  const recordStore = new Map<string, any>()
  let bookIdCounter = 0
  let recordIdCounter = 0

  const shareBookDAO = {
    add: jest.fn((data: any) => {
      const id = `book_${++bookIdCounter}`
      bookStore.set(id, { _id: id, ...data })
      return Promise.resolve(id)
    }),
    findById: jest.fn((id: string) => Promise.resolve(bookStore.get(id) || null)),
    update: jest.fn((id: string, data: any) => {
      const existing = bookStore.get(id)
      if (existing) bookStore.set(id, { ...existing, ...data })
      return Promise.resolve(true)
    }),
    findByInviteCode: jest.fn((code: string) => {
      for (const book of bookStore.values()) {
        if (book.inviteCode === code) return book
      }
      return null
    }),
    isMember: jest.fn((bookId: string, userId: string) => {
      const book = bookStore.get(bookId)
      if (!book) return false
      return book.members.some((m: any) => m.userId === userId)
    }),
  }

  const shareRecordDAO = {
    add: jest.fn((data: any) => {
      const id = `srec_${++recordIdCounter}`
      recordStore.set(id, { _id: id, ...data })
      return Promise.resolve(id)
    }),
    findById: jest.fn((id: string) => Promise.resolve(recordStore.get(id) || null)),
    update: jest.fn((id: string, data: any) => {
      const existing = recordStore.get(id)
      if (existing) recordStore.set(id, { ...existing, ...data })
      return Promise.resolve(true)
    }),
    listByBook: jest.fn((bookId: string, options: any) => {
      const records = Array.from(recordStore.values()).filter((r: any) => {
        if (r.bookId !== bookId) return false
        if (options.status && r.status !== options.status) return false
        if (options.isCommon !== undefined && r.isCommon !== options.isCommon) return false
        return true
      })
      return Promise.resolve({ list: records, total: records.length })
    }),
  }

  const settlementDAO = {}

  return {
    shareBookDAO,
    shareRecordDAO,
    settlementDAO,
    __bookStore: bookStore,
    __recordStore: recordStore,
  }
})

function getStores() {
  const mod = require('../../dao/share-dao')
  return {
    bookStore: mod.__bookStore as Map<string, IShareBook>,
    recordStore: mod.__recordStore as Map<string, IShareRecord>,
    shareBookDAO: mod.shareBookDAO,
    shareRecordDAO: mod.shareRecordDAO,
  }
}

describe('ShareService', () => {
  let service: ShareService

  beforeEach(() => {
    jest.clearAllMocks()
    getStores().bookStore.clear()
    getStores().recordStore.clear()
    service = new ShareService()
  })

  describe('createBook', () => {
    it('应成功创建共享账本并返回 bookId 和 inviteCode', async () => {
      const result = await service.createBook('user_001', { name: '家庭账本' })

      expect(result.bookId).toBeTruthy()
      expect(result.inviteCode).toBeTruthy()
      expect(result.inviteCode.length).toBe(6)
    })

    it('创建者应成为 admin 成员', async () => {
      const result = await service.createBook('user_001', { name: '家庭账本' })

      const book = getStores().bookStore.get(result.bookId)!
      expect(book.members).toHaveLength(1)
      expect(book.members[0].userId).toBe('user_001')
      expect(book.members[0].role).toBe('admin')
    })

    it('未指定 settleCycle 时默认 monthly', async () => {
      const result = await service.createBook('user_001', { name: '家庭账本' })

      const book = getStores().bookStore.get(result.bookId)!
      expect(book.settleCycle).toBe('monthly')
    })

    it('邀请码碰撞时应重试并最终成功', async () => {
      const { shareBookDAO } = getStores()
      let callCount = 0
      const originalImpl = shareBookDAO.findByInviteCode.getMockImplementation()
      shareBookDAO.findByInviteCode.mockImplementation((code: string) => {
        callCount++
        if (callCount <= 2) return Promise.resolve({ _id: 'existing' } as any)
        originalImpl && originalImpl(code)
        for (const book of (require('../../dao/share-dao') as any).__bookStore.values()) {
          if (book.inviteCode === code) return Promise.resolve(book)
        }
        return Promise.resolve(null)
      })

      const result = await service.createBook('user_001', { name: '测试账本' })
      expect(result.inviteCode).toBeTruthy()
      expect(result.inviteCode.length).toBe(6)
      expect(callCount).toBeGreaterThanOrEqual(3)
    })

    it('超过最大重试次数应抛出错误', async () => {
      const { shareBookDAO } = getStores()
      const originalImpl = shareBookDAO.findByInviteCode.getMockImplementation()
      shareBookDAO.findByInviteCode.mockImplementation(() =>
        Promise.resolve({ _id: 'existing' } as any)
      )

      await expect(
        service.createBook('user_001', { name: '测试账本' })
      ).rejects.toThrow('创建账本失败，邀请码生成异常，请重试')

      if (originalImpl) {
        shareBookDAO.findByInviteCode.mockImplementation(originalImpl)
      }
    })
  })

  describe('joinBook', () => {
    it('应通过邀请码成功加入账本', async () => {
      const { bookId, inviteCode } = await service.createBook('user_001', { name: '家庭账本' })

      const result = await service.joinBook('user_002', inviteCode)

      expect(result).toBe(bookId)
    })

    it('无效邀请码应抛出错误', async () => {
      await expect(
        service.joinBook('user_002', 'INVALID')
      ).rejects.toThrow('邀请码无效或已过期')
    })

    it('重复加入应抛出错误', async () => {
      const { inviteCode } = await service.createBook('user_001', { name: '家庭账本' })
      await service.joinBook('user_002', inviteCode)

      await expect(
        service.joinBook('user_002', inviteCode)
      ).rejects.toThrow('已是该账本成员')
    })
  })

  describe('addRecord', () => {
    let bookId: string

    beforeEach(async () => {
      const result = await service.createBook('user_001', { name: '家庭账本' })
      bookId = result.bookId
    })

    it('非成员添加记录应抛出错误', async () => {
      await expect(
        service.addRecord('user_999', {
          bookId,
          type: 'expense',
          amount: 100,
          categoryId: 'food',
          isCommon: false,
        })
      ).rejects.toThrow('不是该账本成员')
    })

    it('应成功添加个人支出记录', async () => {
      const id = await service.addRecord('user_001', {
        bookId,
        type: 'expense',
        amount: 100,
        categoryId: 'food',
        isCommon: false,
      })

      expect(id).toBeTruthy()
      const record = getStores().recordStore.get(id)!
      expect(record.status).toBe('confirmed')
    })

    it('公共支出记录应为 pending 状态', async () => {
      const id = await service.addRecord('user_001', {
        bookId,
        type: 'expense',
        amount: 100,
        categoryId: 'food',
        isCommon: true,
        shareMode: 'average',
      })

      const record = getStores().recordStore.get(id)!
      expect(record.status).toBe('pending')
    })

    it('average 模式应均摊金额', async () => {
      const book = getStores().bookStore.get(bookId)!
      await service.joinBook('user_002', book.inviteCode)

      const id = await service.addRecord('user_001', {
        bookId,
        type: 'expense',
        amount: 100,
        categoryId: 'food',
        isCommon: true,
        shareMode: 'average',
      })

      const record = getStores().recordStore.get(id)!
      expect(record.shareDetails).toHaveLength(2)
      expect(record.shareDetails[0].amount).toBe(50)
      expect(record.shareDetails[1].amount).toBe(50)
    })
  })

  describe('confirmRecord', () => {
    it('记录不存在应抛出错误', async () => {
      await expect(
        service.confirmRecord('user_001', 'nonexistent', 'confirmed')
      ).rejects.toThrow('记录不存在')
    })

    it('重复确认应抛出错误', async () => {
      const { bookId } = await service.createBook('user_001', { name: '家庭账本' })
      const recId = await service.addRecord('user_001', {
        bookId,
        type: 'expense',
        amount: 100,
        categoryId: 'food',
        isCommon: true,
        shareMode: 'average',
      })

      await expect(
        service.confirmRecord('user_001', recId, 'confirmed')
      ).rejects.toThrow('已确认过此记录')
    })

    it('disputed 操作应将状态设为 disputed', async () => {
      const { bookId } = await service.createBook('user_001', { name: '家庭账本' })
      const book = getStores().bookStore.get(bookId)!
      await service.joinBook('user_002', book.inviteCode)

      const recId = await service.addRecord('user_001', {
        bookId,
        type: 'expense',
        amount: 100,
        categoryId: 'food',
        isCommon: true,
        shareMode: 'average',
      })

      await service.confirmRecord('user_002', recId, 'disputed')

      const record = getStores().recordStore.get(recId)!
      expect(record.status).toBe('disputed')
    })
  })

  describe('calculateSettlement', () => {
    it('账本不存在应抛出错误', async () => {
      await expect(
        service.calculateSettlement('nonexistent', '2026-04')
      ).rejects.toThrow('账本不存在')
    })

    it('无公共记录时应返回空结算列表', async () => {
      const { bookId } = await service.createBook('user_001', { name: '家庭账本' })
      const items = await service.calculateSettlement(bookId, '2026-04')
      expect(items).toEqual([])
    })

    it('两人均摊结算：A 付了 100，B 应给 A 50', async () => {
      const { bookId, inviteCode } = await service.createBook('user_001', { name: '家庭账本' })
      await service.joinBook('user_002', inviteCode)

      const recId = await service.addRecord('user_001', {
        bookId,
        type: 'expense',
        amount: 100,
        categoryId: 'food',
        isCommon: true,
        shareMode: 'average',
      })

      const record = getStores().recordStore.get(recId)!
      getStores().recordStore.set(recId, { ...record, status: 'confirmed' })

      const items = await service.calculateSettlement(bookId, '2026-04')

      expect(items.length).toBeGreaterThan(0)
      const item = items.find(
        (i: ISettlementItem) => i.fromUserId === 'user_002' && i.toUserId === 'user_001'
      )
      expect(item).toBeDefined()
      expect(item!.amount).toBe(50)
    })

    it('三人均摊结算：A 付 300，B 和 C 各欠 A 100', async () => {
      const { bookId, inviteCode } = await service.createBook('user_001', { name: '三人账本' })
      await service.joinBook('user_002', inviteCode)
      await service.joinBook('user_003', inviteCode)

      const recId = await service.addRecord('user_001', {
        bookId,
        type: 'expense',
        amount: 300,
        categoryId: 'food',
        isCommon: true,
        shareMode: 'average',
      })

      const record = getStores().recordStore.get(recId)!
      getStores().recordStore.set(recId, { ...record, status: 'confirmed' })

      const items = await service.calculateSettlement(bookId, '2026-04')

      const bToA = items.find((i: ISettlementItem) => i.fromUserId === 'user_002' && i.toUserId === 'user_001')
      const cToA = items.find((i: ISettlementItem) => i.fromUserId === 'user_003' && i.toUserId === 'user_001')

      expect(bToA).toBeDefined()
      expect(cToA).toBeDefined()
      expect(bToA!.amount).toBe(100)
      expect(cToA!.amount).toBe(100)
    })

    it('多人多次付款应正确汇总', async () => {
      const { bookId, inviteCode } = await service.createBook('user_001', { name: '测试账本' })
      await service.joinBook('user_002', inviteCode)

      const rec1 = await service.addRecord('user_001', {
        bookId,
        type: 'expense',
        amount: 100,
        categoryId: 'food',
        isCommon: true,
        shareMode: 'average',
      })

      const rec2 = await service.addRecord('user_002', {
        bookId,
        type: 'expense',
        amount: 60,
        categoryId: 'transport',
        isCommon: true,
        shareMode: 'average',
      })

      const r1 = getStores().recordStore.get(rec1)!
      getStores().recordStore.set(rec1, { ...r1, status: 'confirmed' })
      const r2 = getStores().recordStore.get(rec2)!
      getStores().recordStore.set(rec2, { ...r2, status: 'confirmed' })

      const items = await service.calculateSettlement(bookId, '2026-04')

      expect(items.length).toBeGreaterThan(0)
      const settlement = items.find(
        (i: ISettlementItem) => i.fromUserId === 'user_002' && i.toUserId === 'user_001'
      )
      expect(settlement).toBeDefined()
      expect(settlement!.amount).toBe(20)
    })

    it('结算金额应四舍五入到两位小数', async () => {
      const { bookId, inviteCode } = await service.createBook('user_001', { name: '测试账本' })
      await service.joinBook('user_002', inviteCode)
      await service.joinBook('user_003', inviteCode)

      const recId = await service.addRecord('user_001', {
        bookId,
        type: 'expense',
        amount: 100,
        categoryId: 'food',
        isCommon: true,
        shareMode: 'average',
      })

      const record = getStores().recordStore.get(recId)!
      getStores().recordStore.set(recId, { ...record, status: 'confirmed' })

      const items = await service.calculateSettlement(bookId, '2026-04')

      items.forEach((item: ISettlementItem) => {
        const decimals = (item.amount.toString().split('.')[1] || '').length
        expect(decimals).toBeLessThanOrEqual(2)
      })
    })
  })
})
