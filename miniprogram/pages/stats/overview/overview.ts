import { formatAmount } from '../../../utils/number'
import { getDefaultShareMessage } from '../../../utils/share'

Page({
  data: {
    stats: {
      totalIncome: '0.00',
      totalExpense: '0.00',
      balance: '0.00',
      categoryBreakdown: [] as any[],
      dailyBreakdown: [] as any[],
      accountBreakdown: [] as any[],
    },
    colors: ['#007aff', '#34c759', '#ff3b30', '#FAAD14', '#722ED1', '#13C2C2', '#EB2F96', '#FA8C16'],
    avgPerPerson: '0',
    recordCount: 0,
    trendText: '暂无趋势数据',
    familyBadgeText: '个人账本',
    badgeIcon: '🙋',
    loading: false,
  },

  onShow() {
    this.updateBadge()
    this.loadStats()
  },

  async updateBadge() {
    const mode = wx.getStorageSync('bookMode') || 'single'
    let badgeText = '个人账本'
    let badgeIcon = '🙋'

    if (mode !== 'single') {
      try {
        const result = await wx.cloud.callFunction({
          name: 'share_getStatistics',
          data: { action: 'listBooks' },
        })
        const res = result.result as any
        if (res.code === 0 && res.data && res.data.length > 0) {
          const firstBook = res.data[0]
          if (firstBook && firstBook.members) {
            const memberCount = firstBook.members.length
            badgeText = `${memberCount}人${mode === 'family' ? '家庭' : '共享'}`
            badgeIcon = mode === 'family' ? '👨‍👩‍👧' : '💑'
          }
        }
      } catch (e) {
        badgeText = mode === 'family' ? '家庭模式' : '情侣模式'
        badgeIcon = mode === 'family' ? '👨‍👩‍👧' : '💑'
      }
    }

    this.setData({ familyBadgeText: badgeText, badgeIcon })
  },

  getMemberCount() {
    const mode = wx.getStorageSync('bookMode') || 'single'
    if (mode === 'family') return 3
    if (mode === 'couple') return 2
    return 1
  },

  async loadStats() {
    this.setData({ loading: true })
    const now = new Date()
    const year = now.getFullYear()
    const month = now.getMonth() + 1
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`
    const lastDay = new Date(year, month, 0).getDate()
    const endDate = `${year}-${String(month).padStart(2, '0')}-${lastDay}`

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

        const categoryBreakdown = d.categoryBreakdown
          .filter((c: any) => c.type === 'expense')
          .map((c: any, i: number, arr: any[]) => ({
            ...c,
            displayAmount: formatAmount(c.amount),
            percentage: expense > 0 ? ((c.amount / expense) * 100).toFixed(1) : '0.0',
          }))

        const accountBreakdown = (d.accountBreakdown || []).map((a: any) => ({
          ...a,
          displayAmount: formatAmount(a.amount),
        }))

        this.setData({
          stats: {
            totalIncome: formatAmount(d.totalIncome),
            totalExpense: formatAmount(d.totalExpense),
            balance: formatAmount(d.balance),
            categoryBreakdown,
            dailyBreakdown: d.dailyBreakdown || [],
            accountBreakdown,
          },
          avgPerPerson: formatAmount(avg),
          recordCount: d.recordCount || 0,
          trendText: this.computeTrendText(categoryBreakdown, expense),
        })
      }
    } catch (e) {
      console.error('加载统计失败', e)
    } finally {
      this.setData({ loading: false }, () => {
        const expenseCategories = this.data.stats.categoryBreakdown || []
        if (expenseCategories.length > 0) {
          setTimeout(() => this.drawPieChart(expenseCategories), 300)
        }
      })
    }
  },

  computeTrendText(categoryBreakdown: any[], totalExpense: number): string {
    if (categoryBreakdown.length === 0 || totalExpense === 0) return '暂无趋势数据'
    const top = categoryBreakdown[0]
    return `本月主要支出：${top.categoryName} ¥${top.displayAmount}`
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
        const innerRadius = radius * 0.45
        const total = categories.reduce((sum: number, c: any) => sum + c.amount, 0)

        if (total <= 0) return

        ctx.clearRect(0, 0, width, height)

        let startAngle = -Math.PI / 2
        categories.forEach((cat: any, i: number) => {
          const sliceAngle = (cat.amount / total) * 2 * Math.PI
          ctx.beginPath()
          ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle)
          ctx.arc(centerX, centerY, innerRadius, startAngle + sliceAngle, startAngle, true)
          ctx.closePath()
          ctx.fillStyle = colors[i % colors.length]
          ctx.fill()

          if (cat.percentage >= 5) {
            const midAngle = startAngle + sliceAngle / 2
            const textR = (radius + innerRadius) / 2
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
      })
  },

  onShareAppMessage() {
    return getDefaultShareMessage()
  },
})
