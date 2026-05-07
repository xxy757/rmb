import { formatAmount } from '../../../utils/number'
import { resolveCategoryIcon } from '../../../constants/category'

Page({
  data: {
    activeType: 'expense' as 'expense' | 'income',
    currentYear: 0,
    currentMonth: 0,
    displayMonth: '',
    totalAmount: '0.00',
    totalCount: 0,
    categoryList: [] as any[],
    colors: ['#007aff', '#34c759', '#ff3b30', '#FAAD14', '#722ED1', '#13C2C2', '#EB2F96', '#FA8C16', '#2F54EB', '#A0D911'],
    loading: false,
  },

  onLoad() {
    const now = new Date()
    this.setData({
      currentYear: now.getFullYear(),
      currentMonth: now.getMonth() + 1,
    })
    this.updateDisplayMonth()
  },

  onShow() {
    this.loadData()
  },

  switchType(e: any) {
    this.setData({ activeType: e.currentTarget.dataset.type })
    this.loadData()
  },

  prevMonth() {
    let { currentYear, currentMonth } = this.data
    currentMonth--
    if (currentMonth < 1) { currentMonth = 12; currentYear-- }
    this.setData({ currentYear, currentMonth })
    this.updateDisplayMonth()
    this.loadData()
  },

  nextMonth() {
    let { currentYear, currentMonth } = this.data
    const now = new Date()
    currentMonth++
    if (currentMonth > 12) { currentMonth = 1; currentYear++ }
    if (currentYear > now.getFullYear() || (currentYear === now.getFullYear() && currentMonth > now.getMonth() + 1)) return
    this.setData({ currentYear, currentMonth })
    this.updateDisplayMonth()
    this.loadData()
  },

  updateDisplayMonth() {
    this.setData({
      displayMonth: `${this.data.currentYear}年${this.data.currentMonth}月`,
    })
  },

  async loadData() {
    this.setData({ loading: true })
    const lastDay = new Date(this.data.currentYear, this.data.currentMonth, 0).getDate()
    const startDate = `${this.data.currentYear}-${String(this.data.currentMonth).padStart(2, '0')}-01`
    const endDate = `${this.data.currentYear}-${String(this.data.currentMonth).padStart(2, '0')}-${lastDay}`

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
      console.error('加载分类统计失败', e)
    } finally {
      this.setData({ loading: false })
    }
  },

  processData(data: any) {
    const { activeType } = this.data
    const breakdown = data.categoryBreakdown || []
    const filtered = breakdown.filter((c: any) => c.type === activeType)

    const sorted = filtered.sort((a: any, b: any) => b.amount - a.amount)
    const total = sorted.reduce((sum: number, c: any) => sum + c.amount, 0)
    const maxAmount = sorted.length > 0 ? sorted[0].amount : 1
    const daysInMonth = new Date(this.data.currentYear, this.data.currentMonth, 0).getDate()
    const maxDailyAvg = maxAmount / daysInMonth || 1

    const totalCount = sorted.reduce((sum: number, c: any) => sum + (c.count || 0), 0)

    const categoryList = sorted.map((c: any) => {
      const percentage = total > 0 ? ((c.amount / total) * 100).toFixed(1) : '0.0'
      const dailyAvg = c.amount / daysInMonth
      return {
        ...c,
        displayAmount: formatAmount(c.amount),
        categoryIcon: resolveCategoryIcon(c.categoryIcon),
        percentage,
        percentBar: Math.round((c.amount / maxAmount) * 100),
        dailyAvg: formatAmount(dailyAvg),
        dailyPercent: Math.round((dailyAvg / maxDailyAvg) * 100),
        count: c.count || 0,
      }
    })

    this.setData({
      totalAmount: formatAmount(total),
      totalCount,
      categoryList,
      loading: false,
    }, () => {
      if (sorted.length > 0) {
        setTimeout(() => this.drawPieChart(sorted, total), 300)
      }
    })
  },

  drawPieChart(categories: any[], total: number) {
    const query = wx.createSelectorQuery()
    query.select('#categoryChart')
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

        const colors = this.data.colors
        const centerX = width / 2
        const centerY = height / 2
        const radius = Math.min(centerX, centerY) - 15
        const innerRadius = radius * 0.55

        ctx.clearRect(0, 0, width, height)

        let startAngle = -Math.PI / 2
        const top8 = categories.slice(0, 8)
        const otherTotal = categories.slice(8).reduce((sum: number, c: any) => sum + c.amount, 0)
        const slices = [...top8]
        if (otherTotal > 0) {
          slices.push({ categoryName: '其他', amount: otherTotal })
        }

        slices.forEach((cat, i) => {
          const sliceAngle = (cat.amount / total) * 2 * Math.PI
          ctx.beginPath()
          ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle)
          ctx.arc(centerX, centerY, innerRadius, startAngle + sliceAngle, startAngle, true)
          ctx.closePath()
          ctx.fillStyle = colors[i % colors.length]
          ctx.fill()

          if (cat.amount / total >= 0.05) {
            const midAngle = startAngle + sliceAngle / 2
            const textR = (radius + innerRadius) / 2
            const tx = centerX + Math.cos(midAngle) * textR
            const ty = centerY + Math.sin(midAngle) * textR
            ctx.fillStyle = '#FFF'
            ctx.font = 'bold 10px sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            const pct = Math.round((cat.amount / total) * 100)
            ctx.fillText(`${pct}%`, tx, ty)
          }

          startAngle += sliceAngle
        })

        ctx.fillStyle = '#333'
        ctx.font = 'bold 14px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(`${this.data.currentMonth}月`, centerX, centerY - 10)
        ctx.fillStyle = '#999'
        ctx.font = '11px sans-serif'
        ctx.fillText(this.data.activeType === 'expense' ? '总支出' : '总收入', centerX, centerY + 12)
      })
  },
})
