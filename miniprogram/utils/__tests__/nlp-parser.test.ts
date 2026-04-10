import { parseInput } from '../nlp-parser'

// 固定当前日期
const realDate = Date
const mockDate = '2026-04-07T10:30:00'

beforeAll(() => {
  // @ts-expect-error mock Date
  global.Date = class extends realDate {
    constructor(...args: any[]) {
      if (args.length === 0) {
        super(mockDate)
      } else {
        // @ts-expect-error spread args
        super(...args)
      }
    }
    static now() {
      return new realDate(mockDate).getTime()
    }
  }
})

afterAll(() => {
  global.Date = realDate
})

describe('nlp-parser parseInput', () => {
  // ========================
  // 核心需求用例
  // ========================
  describe('需求规格用例', () => {
    it('应解析"今天打车花了35块"→ type=expense, amount=35, category=transport', () => {
      const result = parseInput('今天打车花了35块')
      expect(result.type).toBe('expense')
      expect(result.amount).toBe(35)
      expect(result.categoryId).toBe('transport')
      expect(result.date).toBe('2026-04-07')
    })

    it('应解析"昨天工资到账12000元"→ type=income, amount=12000, category=salary', () => {
      const result = parseInput('昨天工资到账12000元')
      expect(result.type).toBe('income')
      expect(result.amount).toBe(12000)
      expect(result.categoryId).toBe('salary')
      expect(result.date).toBe('2026-04-06')
    })

    it('应解析"咖啡25元"→ type=expense, amount=25, category=food', () => {
      const result = parseInput('咖啡25元')
      expect(result.type).toBe('expense')
      expect(result.amount).toBe(25)
      expect(result.categoryId).toBe('food')
    })
  })

  // ========================
  // 金额解析
  // ========================
  describe('金额解析', () => {
    it('应解析阿拉伯数字金额（带"元"）', () => {
      const result = parseInput('午饭50元')
      expect(result.amount).toBe(50)
    })

    it('应解析阿拉伯数字金额（带"块"）', () => {
      const result = parseInput('打车30块')
      expect(result.amount).toBe(30)
    })

    it('应解析纯阿拉伯数字', () => {
      const result = parseInput('午餐18')
      expect(result.amount).toBe(18)
    })

    it('应解析小数金额', () => {
      const result = parseInput('咖啡35.5元')
      expect(result.amount).toBe(35.5)
    })

    it('无金额信息时 amount 应为 0', () => {
      const result = parseInput('你好')
      expect(result.amount).toBe(0)
    })
  })

  // ========================
  // 收支类型检测
  // ========================
  describe('收支类型检测', () => {
    it('包含"花"应为 expense', () => {
      expect(parseInput('花了100').type).toBe('expense')
    })

    it('包含"付"应为 expense', () => {
      expect(parseInput('付了200').type).toBe('expense')
    })

    it('包含"买"应为 expense', () => {
      expect(parseInput('买了衣服').type).toBe('expense')
    })

    it('包含"收入"应为 income', () => {
      expect(parseInput('收入500').type).toBe('income')
    })

    it('包含"赚"应为 income', () => {
      expect(parseInput('赚了1000').type).toBe('income')
    })

    it('包含"到账"应为 income', () => {
      expect(parseInput('到账3000').type).toBe('income')
    })

    it('无明确关键词时默认为 expense', () => {
      const result = parseInput('午餐20')
      // expense 关键词 '元' 存在
      expect(result.type).toBe('expense')
    })
  })

  // ========================
  // 分类匹配
  // ========================
  describe('分类匹配', () => {
    it('应匹配交通类关键词', () => {
      expect(parseInput('打车50').categoryId).toBe('transport')
      expect(parseInput('滴滴25').categoryId).toBe('transport')
      expect(parseInput('地铁4').categoryId).toBe('transport')
    })

    it('应匹配餐饮类关键词', () => {
      expect(parseInput('咖啡30').categoryId).toBe('food')
      expect(parseInput('外卖40').categoryId).toBe('food')
      expect(parseInput('火锅200').categoryId).toBe('food')
    })

    it('应匹配工资类关键词', () => {
      expect(parseInput('工资到账10000').categoryId).toBe('salary')
    })

    it('应匹配住房类关键词', () => {
      expect(parseInput('房租3000').categoryId).toBe('housing')
      expect(parseInput('电费100').categoryId).toBe('housing')
    })

    it('应匹配购物类关键词', () => {
      expect(parseInput('淘宝买了200').categoryId).toBe('shopping')
    })

    it('无匹配关键词时默认为 other_expense', () => {
      expect(parseInput('支出50').categoryId).toBe('other_expense')
    })

    it('长关键词优先于短关键词', () => {
      // '微信支付' 包含 '微信' 但应匹配 account，不是 category
      // '星巴克' 比 '咖啡' 等关键词更长
      const result = parseInput('星巴克咖啡35')
      expect(result.categoryId).toBe('food')
    })
  })

  // ========================
  // 账户提取
  // ========================
  describe('账户提取', () => {
    it('应提取"微信"→ wechat', () => {
      expect(parseInput('微信支付了50').account).toBe('wechat')
    })

    it('应提取"支付宝"→ alipay', () => {
      expect(parseInput('支付宝转了100').account).toBe('alipay')
    })

    it('应提取"现金"→ cash', () => {
      expect(parseInput('现金付了20').account).toBe('cash')
    })

    it('应提取"银行卡"→ bank_card', () => {
      expect(parseInput('银行卡刷卡300').account).toBe('bank_card')
    })

    it('无账户关键词时 account 为 undefined', () => {
      expect(parseInput('午餐20').account).toBeUndefined()
    })
  })

  // ========================
  // 日期提取
  // ========================
  describe('日期提取', () => {
    it('包含"今天"应返回当天日期', () => {
      expect(parseInput('今天午饭30').date).toBe('2026-04-07')
    })

    it('包含"昨天"应返回昨天日期', () => {
      expect(parseInput('昨天打车25').date).toBe('2026-04-06')
    })

    it('包含"前天"应返回前天日期', () => {
      expect(parseInput('前天买菜50').date).toBe('2026-04-05')
    })

    it('无日期关键词时默认返回今天', () => {
      expect(parseInput('午饭30').date).toBe('2026-04-07')
    })
  })

  // ========================
  // 备注提取
  // ========================
  describe('备注提取', () => {
    it('应从原始文本中移除金额和日期', () => {
      const result = parseInput('今天打车花了35块')
      expect(result.note).not.toContain('35块')
      expect(result.note).not.toContain('今天')
    })

    it('应保留有效的备注内容', () => {
      const result = parseInput('咖啡25元')
      expect(result.note).toContain('咖啡')
    })
  })

  // ========================
  // 置信度
  // ========================
  describe('置信度计算', () => {
    it('完整信息时置信度应为 100', () => {
      const result = parseInput('今天打车花了35块')
      expect(result.confidence).toBe(100)
    })

    it('缺少分类信息时置信度降低', () => {
      const result = parseInput('花了50')
      expect(result.confidence).toBeLessThan(100)
    })

    it('金额为 0 时置信度降低', () => {
      const result = parseInput('你好世界')
      expect(result.confidence).toBeLessThan(100)
    })
  })
})
