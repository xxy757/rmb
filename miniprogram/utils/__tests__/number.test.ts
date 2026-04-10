import {
  chineseToNumber,
  formatAmount,
  formatAmountChinese,
  extractAmountFromText,
} from '../number'

describe('number 工具函数', () => {
  // ========================
  // chineseToNumber
  // ========================
  describe('chineseToNumber', () => {
    describe('基础中文数字', () => {
      it('应转换"三"→3', () => {
        expect(chineseToNumber('三')).toBe(3)
      })

      it('应转换"五"→5', () => {
        expect(chineseToNumber('五')).toBe(5)
      })

      it('应转换"九"→9', () => {
        expect(chineseToNumber('九')).toBe(9)
      })

      it('应转换"零"→0', () => {
        expect(chineseToNumber('零')).toBe(0)
      })
    })

    describe('含"十"的中文数字', () => {
      it('应转换"十"→10', () => {
        expect(chineseToNumber('十')).toBe(10)
      })

      it('应转换"十五"→15', () => {
        expect(chineseToNumber('十五')).toBe(15)
      })

      it('应转换"三十五"→35', () => {
        expect(chineseToNumber('三十五')).toBe(35)
      })

      it('应转换"八十"→80', () => {
        expect(chineseToNumber('八十')).toBe(80)
      })

      it('应转换"十三"→13', () => {
        expect(chineseToNumber('十三')).toBe(13)
      })
    })

    describe('含"百"的中文数字', () => {
      it('应转换"一百"→100', () => {
        expect(chineseToNumber('一百')).toBe(100)
      })

      it('应转换"一百二"→120', () => {
        expect(chineseToNumber('一百二')).toBe(120)
      })

      it('应转换"二百五十"→250', () => {
        expect(chineseToNumber('二百五十')).toBe(250)
      })

      it('应转换"三百六十五"→365', () => {
        expect(chineseToNumber('三百六十五')).toBe(365)
      })
    })

    describe('含"千"的中文数字', () => {
      it('应转换"一千"→1000', () => {
        expect(chineseToNumber('一千')).toBe(1000)
      })

      it('应转换"两千三百"→2300', () => {
        expect(chineseToNumber('两千三百')).toBe(2300)
      })

      it('应转换"三千五百六十"→3560', () => {
        expect(chineseToNumber('三千五百六十')).toBe(3560)
      })
    })

    describe('含"万"的中文数字', () => {
      it('应转换"一万"→10000', () => {
        expect(chineseToNumber('一万')).toBe(10000)
      })

      it('应转换"一万两千三百"→12300', () => {
        expect(chineseToNumber('一万两千三百')).toBe(12300)
      })

      it('应转换"三万"→30000', () => {
        expect(chineseToNumber('三万')).toBe(30000)
      })
    })

    describe('阿拉伯数字', () => {
      it('应直接解析阿拉伯数字', () => {
        expect(chineseToNumber('35')).toBe(35)
      })

      it('应解析含小数的阿拉伯数字', () => {
        expect(chineseToNumber('3.5')).toBe(3.5)
      })

      it('应从混合文本中提取阿拉伯数字', () => {
        expect(chineseToNumber('abc123def')).toBe(123)
      })
    })

    describe('边界情况', () => {
      it('空字符串应返回 0', () => {
        expect(chineseToNumber('')).toBe(0)
      })
    })
  })

  // ========================
  // formatAmount
  // ========================
  describe('formatAmount', () => {
    it('应格式化正数为两位小数', () => {
      expect(formatAmount(1234.5)).toBe('1,234.50')
    })

    it('应添加千分位分隔符', () => {
      expect(formatAmount(1000000)).toBe('1,000,000.00')
    })

    it('应处理 0', () => {
      expect(formatAmount(0)).toBe('0.00')
    })

    it('showSign=true 时正数加 + 号', () => {
      expect(formatAmount(100, true)).toBe('+100.00')
    })

    it('showSign=true 时负数加 - 号', () => {
      expect(formatAmount(-50, true)).toBe('-50.00')
    })

    it('showSign=false 时负数仍显示负号', () => {
      expect(formatAmount(-50, false)).toBe('50.00')
    })

    it('NaN 应返回 "0.00"', () => {
      expect(formatAmount(NaN)).toBe('0.00')
    })

    it('非数字参数应返回 "0.00"', () => {
      expect(formatAmount('abc' as any)).toBe('0.00')
    })
  })

  // ========================
  // formatAmountChinese
  // ========================
  describe('formatAmountChinese', () => {
    it('0 应返回 "零元"', () => {
      expect(formatAmountChinese(0)).toBe('零元')
    })

    it('整数金额应正确转换（如 100→壹佰元整）', () => {
      expect(formatAmountChinese(100)).toBe('壹佰元整')
    })

    it('含角分的金额应正确转换', () => {
      expect(formatAmountChinese(12.34)).toBe('壹拾贰元叁角肆分')
    })

    it('只有角没有分', () => {
      expect(formatAmountChinese(5.6)).toBe('伍元陆角')
    })

    it('负数应加"负"前缀', () => {
      expect(formatAmountChinese(-100)).toContain('负')
    })

    it('1 应返回 "壹元整"', () => {
      expect(formatAmountChinese(1)).toBe('壹元整')
    })

    it('10 应返回 "壹拾元整"', () => {
      expect(formatAmountChinese(10)).toBe('壹拾元整')
    })

    it('10000 应包含"万"', () => {
      expect(formatAmountChinese(10000)).toContain('万')
    })
  })

  // ========================
  // extractAmountFromText
  // ========================
  describe('extractAmountFromText', () => {
    it('应从"35块"中提取 35', () => {
      expect(extractAmountFromText('35块')).toBe(35)
    })

    it('应从"120.5元"中提取 120.5', () => {
      expect(extractAmountFromText('120.5元')).toBe(120.5)
    })

    it('应从"花了50"中提取 50', () => {
      expect(extractAmountFromText('花了50')).toBe(50)
    })

    it('应从"付了100"中提取 100', () => {
      expect(extractAmountFromText('付了100')).toBe(100)
    })

    it('应从纯数字文本中提取', () => {
      expect(extractAmountFromText('99')).toBe(99)
    })

    it('应从中文数字中提取（如"三十五"）', () => {
      expect(extractAmountFromText('三十五块')).toBe(35)
    })

    it('无任何金额时返回 0', () => {
      expect(extractAmountFromText('你好世界')).toBe(0)
    })

    it('空字符串返回 0', () => {
      expect(extractAmountFromText('')).toBe(0)
    })
  })
})
