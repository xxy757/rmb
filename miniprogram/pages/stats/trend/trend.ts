import { formatDate } from '../../../utils/date'
import { formatAmount } from '../../../utils/number'

type Dimension = 'day' | 'week' | 'month' | 'year'

Page({
  data: {
    activeType: 'expense' as 'expense' | 'income',
    dimension: 'month' as Dimension,
    periodLabel: '',
    totalAmount: '0.00',
    dailyAvg: '0.00',
    periodChangeLabel: '环比',
    periodChange: '0.00%',
    periodChangePositive: true,
    detailList: [] as { label: string; amount: string; percent: number }[],
    loading: false,
    currentYear: 0,
    currentMonth: 0,
  },

  onLoad() {
    const now = new Date()
    this.setData({
      currentYear: now.getFullYear(),
      currentMonth: now.getMonth() + 1,
    })
    this.updatePeriodLabel()
  },

  onShow() {
    this.loadData()
  },

  switchType(e: any) {
    this.setData({ activeType: e.currentTarget.dataset.type })
    this.loadData()
  },

  switchDimension(e: any) {
    this.setData({ dimension: e.currentTarget.dataset.dim as Dimension })
    const now = new Date()
    this.setData({
      currentYear: now.getFullYear(),
      currentMonth: now.getMonth() + 1,
    })
    this.updatePeriodLabel()
    this.loadData()
  },

  prevPeriod() {
    const { dimension, currentYear, currentMonth } = this.data
    if (dimension === 'year') {
      this.setData({ currentYear: currentYear - 1 })
    } else {
      let m = currentMonth - 1
      let y = currentYear
      if (m < 1) { m = 12; y-- }
      this.setData({ currentYear: y, currentMonth: m })
    }
    this.updatePeriodLabel()
    this.loadData()
  },

  nextPeriod() {
    const { dimension, currentYear, currentMonth } = this.data
    const now = new Date()
    if (dimension === 'year') {
      if (currentYear >= now.getFullYear()) return
      this.setData({ currentYear: currentYear + 1 })
    } else {
      let m = currentMonth + 1
      let y = currentYear
      if (m > 12) { m = 1; y++ }
      if (y > now.getFullYear() || (y === now.getFullYear() && m > now.getMonth() + 1)) return
      this.setData({ currentYear: y, currentMonth: m })
    }
    this.updatePeriodLabel()
    this.loadData()
  },

  updatePeriodLabel() {
    const { dimension, currentYear, currentMonth } = this.data
    let label = ''
    switch (dimension) {
      case 'day':
        label = `${currentYear}年${currentMonth}月`
        break
      case 'week':
        label = `${currentYear}年${currentMonth}月`
        break
      case 'month':
        label = `${currentYear}年`
        break
      case 'year':
        label = `${currentYear - 4} - ${currentYear}`
        break
    }
    this.setData({ periodLabel: label })
  },

  getDateRange(): { startDate: string; endDate: string } {
    const { dimension, currentYear, currentMonth } = this.data
    const now = new Date()
    switch (dimension) {
      case 'day': {
        const lastDay = new Date(currentYear, currentMonth, 0).getDate()
        return {
          startDate: `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`,
          endDate: `${currentYear}-${String(currentMonth).padStart(2, '0')}-${lastDay}`,
        }
      }
      case 'week': {
        const lastDay = new Date(currentYear, currentMonth, 0).getDate()
        return {
          startDate: `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`,
          endDate: `${currentYear}-${String(currentMonth).padStart(2, '0')}-${lastDay}`,
        }
      }
      case 'month': {
        return {
          startDate: `${currentYear}-01-01`,
          endDate: `${currentYear}-12-31`,
        }
      }
      case 'year': {
        return {
          startDate: `${currentYear - 4}-01-01`,
          endDate: `${currentYear}-12-31`,
        }
      }
    }
  },

  async loadData() {
    this.setData({ loading: true })
    const { startDate, endDate } = this.getDateRange()
    try {
      const result = await wx.cloud.callFunction({
        name: 'record_getStats',
        data: { startDate, endDate },
      })
      const res = result.result as any
      if (res.code === 0) {
        this.processData(res.data)
      }
    } catch (e) {
      console.error('加载趋势数据失败', e)
    } finally {
      this.setData({ loading: false })
    }
  },

  processData(data: any) {
    const { activeType, dimension } = this.data
    const daily = data.dailyBreakdown || []
    const values = daily.map((d: any) => activeType === 'expense' ? d.expense : d.income)

    const total = values.reduce((sum: number, v: number) => sum + v, 0)
    const dayCount = values.length || 1
    const avg = total / dayCount

    const grouped = this.groupByDimension(daily, dimension, activeType)
    const maxVal = Math.max(...grouped.map((g: any) => g.value), 1)

    const detailList = grouped.map((g: any) => ({
      label: g.label,
      amount: formatAmount(g.value),
      percent: Math.round((g.value / maxVal) * 100),
    }))

    const change = this.calculateChange(grouped)
    this.setData({
      totalAmount: formatAmount(total),
      dailyAvg: formatAmount(avg),
      periodChange: change.text,
      periodChangePositive: change.positive,
      detailList,
      loading: false,
    }, () => {
      if (grouped.length > 0) {
        setTimeout(() => this.drawChart(grouped), 300)
      }
    })
  },

  groupByDimension(daily: any[], dimension: Dimension, type: string): { label: string; value: number }[] {
    if (dimension === 'day') {
      return daily.map(d => ({
        label: d.date.split('-')[2] + '日',
        value: type === 'expense' ? d.expense : d.income,
      }))
    }

    if (dimension === 'week') {
      const weeks: { label: string; value: number }[] = []
      for (let i = 0; i < daily.length; i += 7) {
        const weekSlice = daily.slice(i, i + 7)
        const weekSum = weekSlice.reduce((s, d) => s + (type === 'expense' ? d.expense : d.income), 0)
        weeks.push({
          label: `第${Math.floor(i / 7) + 1}周`,
          value: weekSum,
        })
      }
      return weeks
    }

    if (dimension === 'month') {
      const monthMap: Record<number, number> = {}
      daily.forEach(d => {
        const month = parseInt(d.date.split('-')[1], 10)
        if (!monthMap[month]) monthMap[month] = 0
        monthMap[month] += type === 'expense' ? d.expense : d.income
      })
      return Object.entries(monthMap).map(([m, v]) => ({
        label: `${m}月`,
        value: v,
      }))
    }

    const yearMap: Record<string, number> = {}
    daily.forEach(d => {
      const year = d.date.split('-')[0]
      if (!yearMap[year]) yearMap[year] = 0
      yearMap[year] += type === 'expense' ? d.expense : d.income
    })
    return Object.entries(yearMap).map(([y, v]) => ({
      label: `${y}年`,
      value: v,
    }))
  },

  calculateChange(grouped: { value: number }[]): { text: string; positive: boolean } {
    if (grouped.length < 2) return { text: '0.00%', positive: true }
    const last = grouped[grouped.length - 1].value
    const prev = grouped[grouped.length - 2].value
    if (prev === 0) return { text: last > 0 ? '+100%' : '0.00%', positive: true }
    const change = ((last - prev) / prev) * 100
    const isIncome = this.data.activeType === 'income'
    return {
      text: `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`,
      positive: isIncome ? change >= 0 : change <= 0,
    }
  },

  drawChart(grouped: { label: string; value: number }[]) {
    if (!grouped.length) return

    const query = wx.createSelectorQuery()
    query.select('#trendCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res[0]) return
        const canvas = res[0].node
        const ctx = canvas.getContext('2d')
        const dpr = wx.getWindowInfo().pixelRatio
        const width = res[0].width
        const height = res[0].height
        canvas.width = width * dpr
        canvas.height = height * dpr
        ctx.scale(dpr, dpr)

        const padding = { top: 20, right: 20, bottom: 40, left: 50 }
        const chartW = width - padding.left - padding.right
        const chartH = height - padding.top - padding.bottom
        const maxVal = Math.max(...grouped.map(g => g.value), 1)

        ctx.clearRect(0, 0, width, height)

        ctx.strokeStyle = '#E8E8E8'
        ctx.lineWidth = 0.5
        for (let i = 0; i <= 4; i++) {
          const y = padding.top + (chartH / 4) * i
          ctx.beginPath()
          ctx.moveTo(padding.left, y)
          ctx.lineTo(width - padding.right, y)
          ctx.stroke()
        }

        const barWidth = Math.min(chartW / grouped.length * 0.6, 40)
        const gap = chartW / grouped.length

        grouped.forEach((g, i) => {
          const barH = (g.value / maxVal) * chartH
          const x = padding.left + gap * i + (gap - barWidth) / 2
          const y = padding.top + chartH - barH

          const gradient = ctx.createLinearGradient(x, y, x, padding.top + chartH)
          gradient.addColorStop(0, this.data.activeType === 'expense' ? '#ff3b30' : '#34c759')
          gradient.addColorStop(1, this.data.activeType === 'expense' ? 'rgba(255,77,79,0.2)' : 'rgba(82,196,26,0.2)')
          ctx.fillStyle = gradient
          ctx.beginPath()
          if (ctx.roundRect) {
            ctx.roundRect(x, y, barWidth, barH, [4, 4, 0, 0])
          } else {
            ctx.rect(x, y, barWidth, barH)
          }
          ctx.fill()
        })

        const values = grouped.map(g => g.value)
        const avg = values.reduce((s, v) => s + v, 0) / values.length
        const avgY = padding.top + chartH - (avg / maxVal) * chartH

        ctx.strokeStyle = this.data.activeType === 'expense' ? '#ff3b30' : '#34c759'
        ctx.lineWidth = 1.5
        ctx.setLineDash([6, 3])
        ctx.beginPath()
        ctx.moveTo(padding.left, avgY)
        ctx.lineTo(width - padding.right, avgY)
        ctx.stroke()
        ctx.setLineDash([])

        ctx.fillStyle = '#999'
        ctx.font = '10px sans-serif'
        ctx.textAlign = 'center'
        const step = Math.ceil(grouped.length / 7)
        for (let i = 0; i < grouped.length; i += step) {
          const x = padding.left + gap * i + gap / 2
          ctx.fillText(grouped[i].label, x, height - 8)
        }
      })
  },

  onChartTouch() {},
})
