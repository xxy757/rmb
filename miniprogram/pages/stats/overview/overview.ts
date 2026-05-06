import { formatDate } from '../../../utils/date'
import { formatAmount } from '../../../utils/number'
import { getDefaultShareMessage } from '../../../utils/share'

Page({
  data: {
    currentYear: 0,
    currentMonth: 0,
    displayMonth: '',
    stats: {
      totalIncome: '0.00',
      totalExpense: '0.00',
      balance: '0.00',
      categoryBreakdown: [] as any[],
      dailyBreakdown: [] as any[],
    },
    colors: ['#007aff', '#52C41A', '#FF4D4F', '#FAAD14', '#722ED1', '#13C2C2', '#EB2F96', '#FA8C16'],
    avgPerPerson: '0',
    recordCount: 0,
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
    this.loadStats()
  },

  updateDisplayMonth() {
    this.setData({
      displayMonth: `${this.data.currentYear}年${this.data.currentMonth}月`,
    })
  },

  prevMonth() {
    let { currentYear, currentMonth } = this.data
    currentMonth--
    if (currentMonth < 1) {
      currentMonth = 12
      currentYear--
    }
    this.setData({ currentYear, currentMonth })
    this.updateDisplayMonth()
    this.loadStats()
  },

  nextMonth() {
    let { currentYear, currentMonth } = this.data
    const now = new Date()
    currentMonth++
    if (currentMonth > 12) {
      currentMonth = 1
      currentYear++
    }
    if (currentYear > now.getFullYear() || (currentYear === now.getFullYear() && currentMonth > now.getMonth() + 1)) return
    this.setData({ currentYear, currentMonth })
    this.updateDisplayMonth()
    this.loadStats()
  },

  getMemberCount() {
    const mode = wx.getStorageSync('bookMode') || 'single'
    if (mode === 'family') return 3
    if (mode === 'couple') return 2
    return 1
  },

  async loadStats() {
    this.setData({ loading: true })
    const startDate = `${this.data.currentYear}-${String(this.data.currentMonth).padStart(2, '0')}-01`
    const lastDay = new Date(this.data.currentYear, this.data.currentMonth, 0).getDate()
    const endDate = `${this.data.currentYear}-${String(this.data.currentMonth).padStart(2, '0')}-${lastDay}`

    try {
      const result = await wx.cloud.callFunction({
        name: 'record_getStats',
        data: { startDate, endDate },
      })
      const res = result.result as any
      if (res.code === 0) {
        const d = res.data
        const expense = d.totalExpense || 0
        const memberCount = this.getMemberCount()
        const avg = memberCount > 0 ? expense / memberCount : expense
        this.setData({
          stats: {
            totalIncome: formatAmount(d.totalIncome),
            totalExpense: formatAmount(d.totalExpense),
            balance: formatAmount(d.balance),
            categoryBreakdown: d.categoryBreakdown
              .filter((c: any) => c.type === 'expense')
              .map((c: any, i: number, arr: any[]) => ({
                ...c,
                displayAmount: formatAmount(c.amount),
                barWidth: arr.length > 0 && arr[0].amount > 0
                  ? Math.round((c.amount / arr[0].amount) * 100)
                  : 0,
              })),
            dailyBreakdown: d.dailyBreakdown,
          },
          avgPerPerson: formatAmount(avg),
          recordCount: d.recordCount || d.dailyBreakdown.length || 0,
        })
      }
    } catch (e) {
      console.error('加载统计失败', e)
    } finally {
      this.setData({ loading: false }, () => {
        setTimeout(() => {
          const d = this.data.stats
          if (d.dailyBreakdown && d.dailyBreakdown.length > 0) {
            this.drawTrendChart(d.dailyBreakdown)
          }
          const expenseCategories = d.categoryBreakdown || []
          if (expenseCategories.length > 0) {
            this.drawPieChart(expenseCategories)
          }
        }, 300)
      })
    }
  },

  drawTrendChart(daily: any[]) {
    if (!daily.length) return

    const query = wx.createSelectorQuery()
    query.select('#trendChart')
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

        const padding = { top: 20, right: 20, bottom: 30, left: 50 }
        const chartW = width - padding.left - padding.right
        const chartH = height - padding.top - padding.bottom

        const maxVal = Math.max(...daily.map((d: any) => Math.max(d.income, d.expense)), 1)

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

        const drawLine = (data: number[], color: string) => {
          ctx.strokeStyle = color
          ctx.lineWidth = 2
          ctx.beginPath()
          data.forEach((val, i) => {
            const x = padding.left + (chartW / Math.max(daily.length - 1, 1)) * i
            const y = padding.top + chartH - (val / maxVal) * chartH
            if (i === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          })
          ctx.stroke()
        }

        drawLine(daily.map((d: any) => d.income), '#52C41A')
        drawLine(daily.map((d: any) => d.expense), '#FF4D4F')

        ctx.fillStyle = '#999'
        ctx.font = '10px sans-serif'
        ctx.textAlign = 'center'
        const step = Math.ceil(daily.length / 6)
        for (let i = 0; i < daily.length; i += step) {
          const x = padding.left + (chartW / Math.max(daily.length - 1, 1)) * i
          const day = daily[i].date.split('-')[2]
          ctx.fillText(day, x, height - 5)
        }
      })
  },

  drawPieChart(categories: any[]) {
    if (!categories.length) return

    const query = wx.createSelectorQuery()
    query.select('#pieChart')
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
        const radius = Math.min(centerX, centerY) - 10
        const total = categories.reduce((sum: number, c: any) => sum + c.amount, 0)

        if (total <= 0) return

        ctx.clearRect(0, 0, width, height)

        let startAngle = -Math.PI / 2
        categories.forEach((cat: any, i: number) => {
          const sliceAngle = (cat.amount / total) * 2 * Math.PI
          ctx.beginPath()
          ctx.moveTo(centerX, centerY)
          ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle)
          ctx.closePath()
          ctx.fillStyle = colors[i % colors.length]
          ctx.fill()

          if (cat.percentage >= 5) {
            const midAngle = startAngle + sliceAngle / 2
            const textR = radius * 0.65
            const tx = centerX + Math.cos(midAngle) * textR
            const ty = centerY + Math.sin(midAngle) * textR
            ctx.fillStyle = '#FFF'
            ctx.font = 'bold 10px sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText(`${cat.percentage}%`, tx, ty)
          }

          startAngle += sliceAngle
        })

        ctx.beginPath()
        ctx.arc(centerX, centerY, radius * 0.35, 0, 2 * Math.PI)
        ctx.fillStyle = '#FFFFFF'
        ctx.fill()
      })
  },

  onChartTouch() {},

  goTrend() {
    wx.navigateTo({ url: '/pages/stats/trend/trend' })
  },

  goCategory() {
    wx.navigateTo({ url: '/pages/stats/category/category' })
  },

  onShareAppMessage() {
    return getDefaultShareMessage()
  },
})
