import {
  formatDate,
  getMonthRange,
  getCurrentMonth,
  parseRelativeDate,
  getDaysBetween,
  getWeekRange,
  isToday,
  getRelativeTimeLabel,
} from '../date'

describe('date 工具函数', () => {
  // 固定当前日期以便测试相对日期函数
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

  // ========================
  // formatDate
  // ========================
  describe('formatDate', () => {
    it('应将 Date 对象格式化为 YYYY-MM-DD（默认格式）', () => {
      const date = new Date('2026-03-15')
      expect(formatDate(date)).toBe('2026-03-15')
    })

    it('应将字符串日期格式化为 YYYY-MM-DD', () => {
      expect(formatDate('2026-01-09')).toBe('2026-01-09')
    })

    it('应支持 YYYY-MM-DD HH:mm:ss 格式', () => {
      const date = new Date('2026-03-15T08:05:03')
      expect(formatDate(date, 'YYYY-MM-DD HH:mm:ss')).toBe('2026-03-15 08:05:03')
    })

    it('应正确补零（个位数月份和日期）', () => {
      const date = new Date('2026-01-05')
      expect(formatDate(date)).toBe('2026-01-05')
    })

    it('应支持仅 MM-DD 格式', () => {
      const date = new Date('2026-12-25')
      expect(formatDate(date, 'MM-DD')).toBe('12-25')
    })
  })

  // ========================
  // getMonthRange
  // ========================
  describe('getMonthRange', () => {
    it('应返回 2026年3月 的起止日期', () => {
      const range = getMonthRange(2026, 3)
      expect(range.start).toBe('2026-03-01')
      expect(range.end).toBe('2026-03-31')
    })

    it('应正确处理 2 月（非闰年）', () => {
      const range = getMonthRange(2025, 2)
      expect(range.start).toBe('2025-02-01')
      expect(range.end).toBe('2025-02-28')
    })

    it('应正确处理 2 月（闰年）', () => {
      const range = getMonthRange(2024, 2)
      expect(range.start).toBe('2024-02-01')
      expect(range.end).toBe('2024-02-29')
    })

    it('应正确处理 12 月', () => {
      const range = getMonthRange(2026, 12)
      expect(range.start).toBe('2026-12-01')
      expect(range.end).toBe('2026-12-31')
    })

    it('应正确处理 1 月', () => {
      const range = getMonthRange(2026, 1)
      expect(range.start).toBe('2026-01-01')
      expect(range.end).toBe('2026-01-31')
    })
  })

  // ========================
  // getCurrentMonth
  // ========================
  describe('getCurrentMonth', () => {
    it('应返回当前月份字符串（YYYY-MM 格式）', () => {
      const result = getCurrentMonth()
      // mockDate 为 2026-04-07
      expect(result).toBe('2026-04')
    })
  })

  // ========================
  // parseRelativeDate
  // ========================
  describe('parseRelativeDate', () => {
    it('应解析"今天"为当日日期', () => {
      expect(parseRelativeDate('今天')).toBe('2026-04-07')
    })

    it('应解析"今日"为当日日期', () => {
      expect(parseRelativeDate('今日')).toBe('2026-04-07')
    })

    it('应解析"昨天"为前一日', () => {
      expect(parseRelativeDate('昨天')).toBe('2026-04-06')
    })

    it('应解析"昨日"为前一日', () => {
      expect(parseRelativeDate('昨日')).toBe('2026-04-06')
    })

    it('应解析"前天"为前两日', () => {
      expect(parseRelativeDate('前天')).toBe('2026-04-05')
    })

    it('应解析"3月15号"格式', () => {
      expect(parseRelativeDate('3月15号')).toBe('2026-03-15')
    })

    it('应解析"12月5日"格式', () => {
      expect(parseRelativeDate('12月5日')).toBe('2026-12-05')
    })

    it('应解析"2025年6月10号"格式', () => {
      expect(parseRelativeDate('2025年6月10号')).toBe('2025-06-10')
    })

    it('应解析"2024年1月3日"格式', () => {
      expect(parseRelativeDate('2024年1月3日')).toBe('2024-01-03')
    })

    it('无匹配时返回 null', () => {
      expect(parseRelativeDate('明天')).toBeNull()
    })

    it('空字符串返回 null', () => {
      expect(parseRelativeDate('')).toBeNull()
    })
  })

  // ========================
  // getDaysBetween
  // ========================
  describe('getDaysBetween', () => {
    it('应计算同月两日期间的天数差', () => {
      expect(getDaysBetween('2026-04-01', '2026-04-07')).toBe(6)
    })

    it('应计算跨月两日期间的天数差', () => {
      expect(getDaysBetween('2026-03-25', '2026-04-05')).toBe(11)
    })

    it('相同日期应返回 0', () => {
      expect(getDaysBetween('2026-04-07', '2026-04-07')).toBe(0)
    })

    it('结束日期早于起始日期应返回负数', () => {
      expect(getDaysBetween('2026-04-07', '2026-04-01')).toBe(-6)
    })
  })

  // ========================
  // getWeekRange
  // ========================
  describe('getWeekRange', () => {
    it('应返回包含指定日期的那一周（周一到周日）', () => {
      // 2026-04-07 是周二
      const range = getWeekRange('2026-04-07')
      expect(range.start).toBe('2026-04-06') // 周一
      expect(range.end).toBe('2026-04-12')   // 周日
    })

    it('如果日期本身是周一，start 应等于该日期', () => {
      // 2026-04-06 是周一
      const range = getWeekRange('2026-04-06')
      expect(range.start).toBe('2026-04-06')
      expect(range.end).toBe('2026-04-12')
    })

    it('如果日期本身是周日，end 应等于该日期', () => {
      // 2026-04-12 是周日
      const range = getWeekRange('2026-04-12')
      expect(range.start).toBe('2026-04-06')
      expect(range.end).toBe('2026-04-12')
    })

    it('应正确处理跨月的周', () => {
      // 2026-03-30 是周一
      const range = getWeekRange('2026-03-30')
      expect(range.start).toBe('2026-03-30')
      expect(range.end).toBe('2026-04-05')
    })
  })

  // ========================
  // isToday
  // ========================
  describe('isToday', () => {
    it('当天日期应返回 true', () => {
      expect(isToday('2026-04-07')).toBe(true)
    })

    it('非当天日期应返回 false', () => {
      expect(isToday('2026-04-06')).toBe(false)
    })

    it('完全不同的日期应返回 false', () => {
      expect(isToday('2025-12-25')).toBe(false)
    })
  })

  // ========================
  // getRelativeTimeLabel
  // ========================
  describe('getRelativeTimeLabel', () => {
    it('今天应返回"今天"', () => {
      expect(getRelativeTimeLabel('2026-04-07')).toBe('今天')
    })

    it('昨天应返回"昨天"', () => {
      expect(getRelativeTimeLabel('2026-04-06')).toBe('昨天')
    })

    it('前天应返回"前天"', () => {
      expect(getRelativeTimeLabel('2026-04-05')).toBe('前天')
    })

    it('3天前应返回"3天前"', () => {
      expect(getRelativeTimeLabel('2026-04-04')).toBe('3天前')
    })

    it('7天前应返回"7天前"', () => {
      expect(getRelativeTimeLabel('2026-03-31')).toBe('7天前')
    })

    it('超过7天应返回原始日期字符串', () => {
      expect(getRelativeTimeLabel('2026-03-20')).toBe('2026-03-20')
    })
  })
})
