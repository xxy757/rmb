import { formatDate } from '../../utils/date'
import { formatAmount } from '../../utils/number'

const app = getApp<IAppOption>()

Page({
  data: {
    currentMonth: '',
    activeTab: 'expense' as 'expense' | 'income',
    totalIncome: '0.00',
    totalExpense: '0.00',
    balance: '0.00',
    balancePositive: true,
    todayIncome: '0.00',
    todayExpense: '0.00',
    todayCount: 0,
    recentRecords: [] as any[],
    loading: false,
  },

  onLoad() {
    this.setCurrentMonth()
  },

  onShow() {
    this.loadAllData()
  },

  onPullDownRefresh() {
    this.loadAllData()
    wx.stopPullDownRefresh()
  },

  setCurrentMonth() {
    const now = new Date()
    const year = now.getFullYear()
    const month = now.getMonth() + 1
    this.setData({
      currentMonth: `${year}年${month}月`,
    })
  },

  async loadAllData() {
    if (!app.globalData.userInfo) return
    this.setData({ loading: true })
    try {
      await Promise.all([
        this.loadOverview(),
        this.loadTodayStats(),
        this.loadRecentRecords(),
      ])
    } finally {
      this.setData({ loading: false })
    }
  },

  async loadOverview() {
    try {
      const now = new Date()
      const startDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
      const endDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${lastDay}`

      const result = await wx.cloud.callFunction({
        name: 'record_getStats',
        data: { startDate, endDate },
      })
      const res = result.result as any
      if (res.code === 0) {
        const stats = res.data
        const balance = (stats.totalIncome || 0) - (stats.totalExpense || 0)
        this.setData({
          totalIncome: formatAmount(stats.totalIncome),
          totalExpense: formatAmount(stats.totalExpense),
          balance: formatAmount(Math.abs(balance)),
          balancePositive: balance >= 0,
        })
      }
    } catch (e) {
      console.error('加载概览失败', e)
    }
  },

  async loadTodayStats() {
    try {
      const today = formatDate(new Date())
      const result = await wx.cloud.callFunction({
        name: 'record_getStats',
        data: { startDate: today, endDate: today },
      })
      const res = result.result as any
      if (res.code === 0) {
        const stats = res.data
        this.setData({
          todayIncome: formatAmount(stats.totalIncome || 0),
          todayExpense: formatAmount(stats.totalExpense || 0),
          todayCount: (stats.dailyBreakdown || []).reduce((sum: number, d: any) => sum + (d.count || 0), 0),
        })
      }
    } catch (e) {
      console.error('加载今日统计失败', e)
    }
  },

  async loadRecentRecords() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'record_list',
        data: {
          page: 1,
          pageSize: 10,
        },
      })
      const res = result.result as any
      if (res.code === 0) {
        this.setData({
          recentRecords: (res.data.list || []).map((item: any) => ({
            ...item,
            amount: formatAmount(item.amount),
            date: this.formatDisplayDate(item.date),
          })),
        })
      }
    } catch (e) {
      console.error('加载记录失败', e)
    }
  },

  formatDisplayDate(dateStr: string): string {
    const today = formatDate(new Date())
    const yesterday = formatDate(new Date(Date.now() - 86400000))
    if (dateStr === today) return '今天'
    if (dateStr === yesterday) return '昨天'
    const parts = dateStr.split('-')
    return `${parseInt(parts[1])}/${parseInt(parts[2])}`
  },

  switchTab(e: any) {
    this.setData({
      activeTab: e.currentTarget.dataset.tab,
    })
  },

  goToAddRecord(e?: any) {
    const type = e?.currentTarget?.dataset?.type || 'expense'
    wx.navigateTo({ url: `/pages/record/add/add?type=${type}` })
  },

  goToRecordList() {
    wx.switchTab({ url: '/pages/record/list/list' })
  },

  goToDetail(e: any) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/record/detail/detail?id=${id}` })
  },

  goToStats() {
    wx.switchTab({ url: '/pages/stats/overview/overview' })
  },

  goToCategory() {
    wx.navigateTo({ url: '/pages/category/list/list' })
  },
})
