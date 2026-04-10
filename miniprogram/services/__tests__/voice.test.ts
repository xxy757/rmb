import { VoiceService } from '../voice'
import { IParseResult, IVoiceTemplate } from '../../types/voice'

jest.mock('../../utils/nlp-parser', () => ({
  parseInput: jest.fn((text: string) => {
    const amountMatch = text.match(/(\d+\.?\d*)/)
    const amount = amountMatch ? parseFloat(amountMatch[1]) : 0
    let type: 'income' | 'expense' = 'expense'
    let categoryId = 'other'
    if (/工资|到账/.test(text)) { type = 'income'; categoryId = 'salary' }
    else if (/打车|出租|地铁|公交/.test(text)) categoryId = 'transport'
    else if (/咖啡|午餐|晚餐|早餐|奶茶|吃饭|餐|食物/.test(text)) categoryId = 'food'
    return {
      type,
      amount,
      categoryId,
      date: '2026-04-07',
      note: text.replace(/[\d元块角毛花了付到账工资]+/g, '').trim() || text,
      confidence: amount > 0 ? 90 : 0,
    }
  }),
}))

let mockStore: Map<string, any> = new Map()
let idCounter = 0

jest.mock('../../dao/template-dao', () => {
  const store = new Map<string, any>()
  let counter = 0
  const dao = {
    add: jest.fn((data: any) => {
      const id = `tpl_${++counter}`
      store.set(id, { _id: id, ...data })
      return Promise.resolve(id)
    }),
    findById: jest.fn((id: string) => Promise.resolve(store.get(id) || null)),
    findByPhrase: jest.fn((userId: string, phrase: string) => {
      for (const tpl of store.values()) {
        if (tpl.userId === userId && tpl.phrase === phrase) return tpl
      }
      return null
    }),
    incrementUseCount: jest.fn((id: string) => {
      const tpl = store.get(id)
      if (tpl) store.set(id, { ...tpl, useCount: (tpl.useCount || 0) + 1 })
      return Promise.resolve()
    }),
    listByUser: jest.fn((userId: string) => {
      const templates = Array.from(store.values()).filter(t => t.userId === userId)
      return Promise.resolve({ list: templates, total: templates.length })
    }),
    remove: jest.fn((id: string) => { store.delete(id); return Promise.resolve(true) }),
    update: jest.fn((id: string, data: any) => {
      const existing = store.get(id)
      if (existing) store.set(id, { ...existing, ...data })
      return Promise.resolve(true)
    }),
  }

  const origModule = jest.requireActual('../../dao/template-dao')
  return { ...origModule, templateDAO: dao, __store: store, __counter: counter }
})

function getMockDAO() {
  return require('../../dao/template-dao').templateDAO
}

function getMockStore() {
  return require('../../dao/template-dao').__store as Map<string, any>
}

describe('VoiceService', () => {
  let service: VoiceService

  beforeEach(() => {
    jest.clearAllMocks()
    getMockStore().clear()
    service = new VoiceService()
  })

  describe('parseText', () => {
    it('应正确解析"今天打车花了35块"', () => {
      const result = service.parseText('今天打车花了35块')
      expect(result.amount).toBe(35)
      expect(result.type).toBe('expense')
      expect(result.categoryId).toBe('transport')
    })

    it('应正确解析"昨天工资到账12000元"', () => {
      const result = service.parseText('昨天工资到账12000元')
      expect(result.amount).toBe(12000)
      expect(result.type).toBe('income')
      expect(result.categoryId).toBe('salary')
    })

    it('应正确解析"咖啡25元"', () => {
      const result = service.parseText('咖啡25元')
      expect(result.amount).toBe(25)
      expect(result.categoryId).toBe('food')
    })

    it('应返回包含所有必要字段的 IParseResult', () => {
      const result = service.parseText('午餐30元')
      expect(result).toHaveProperty('type')
      expect(result).toHaveProperty('amount')
      expect(result).toHaveProperty('categoryId')
      expect(result).toHaveProperty('date')
      expect(result).toHaveProperty('note')
      expect(result).toHaveProperty('confidence')
    })

    it('空文本也能解析（不抛异常）', () => {
      expect(() => service.parseText('')).not.toThrow()
    })
  })

  describe('saveTemplate', () => {
    it('应成功保存新模板', async () => {
      const parsed: IParseResult = {
        type: 'expense',
        amount: 35,
        categoryId: 'transport',
        date: '2026-04-07',
        note: '打车',
        confidence: 100,
      }

      const id = await service.saveTemplate('user_001', '打车35', parsed)
      expect(id).toBeTruthy()
      expect(getMockDAO().add).toHaveBeenCalledTimes(1)
    })

    it('重复短语应增加 useCount 而非创建新模板', async () => {
      const parsed: IParseResult = {
        type: 'expense',
        amount: 35,
        categoryId: 'transport',
        date: '2026-04-07',
        note: '打车',
        confidence: 100,
      }

      const id1 = await service.saveTemplate('user_001', '打车35', parsed)
      const id2 = await service.saveTemplate('user_001', '打车35', parsed)

      expect(id1).toBe(id2)
      expect(getMockDAO().add).toHaveBeenCalledTimes(1)
      expect(getMockDAO().incrementUseCount).toHaveBeenCalledTimes(1)
    })
  })

  describe('getTemplates', () => {
    it('应返回用户的模板列表', async () => {
      const parsed: IParseResult = {
        type: 'expense',
        amount: 35,
        categoryId: 'transport',
        date: '2026-04-07',
        note: '打车',
        confidence: 100,
      }

      await service.saveTemplate('user_001', '打车35', parsed)
      await service.saveTemplate('user_001', '午餐20', {
        ...parsed,
        amount: 20,
        categoryId: 'food',
        note: '午餐',
      })

      const result = await service.getTemplates('user_001')
      expect(result.list.length).toBe(2)
      expect(result.total).toBe(2)
    })

    it('无模板时应返回空列表', async () => {
      const result = await service.getTemplates('user_001')
      expect(result.list).toEqual([])
      expect(result.total).toBe(0)
    })
  })

  describe('deleteTemplate', () => {
    it('应成功删除自己的模板', async () => {
      const parsed: IParseResult = {
        type: 'expense',
        amount: 35,
        categoryId: 'transport',
        date: '2026-04-07',
        note: '打车',
        confidence: 100,
      }

      const id = await service.saveTemplate('user_001', '打车35', parsed)
      const result = await service.deleteTemplate('user_001', id)
      expect(result).toBe(true)
    })

    it('模板不存在应抛出错误', async () => {
      await expect(
        service.deleteTemplate('user_001', 'nonexistent')
      ).rejects.toThrow('模板不存在')
    })

    it('无权删除他人模板应抛出错误', async () => {
      const parsed: IParseResult = {
        type: 'expense',
        amount: 35,
        categoryId: 'transport',
        date: '2026-04-07',
        note: '打车',
        confidence: 100,
      }

      const id = await service.saveTemplate('user_001', '打车35', parsed)

      await expect(
        service.deleteTemplate('user_002', id)
      ).rejects.toThrow('无权删除此模板')
    })
  })
})
