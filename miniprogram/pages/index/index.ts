import { formatDate } from '../../utils/date'
import { formatAmount } from '../../utils/number'
import { resolveCategoryIcon } from '../../constants/category'
import { getDefaultShareMessage } from '../../utils/share'

const app = getApp<IAppOption>()

Page({
  data: {
    currentMonth: '',
    totalExpense: '0.00',
    totalIncome: '0.00',
    totalExpenseNum: 0,
    avgPerPerson: '0',
    balanceText: '暂无数据',
    familyBadgeText: '个人账本',
    badgeIcon: '🙋',
    pendingRecords: [] as any[],
    recentRecords: [] as any[],
    loading: false,
    _memberCount: 1,
  },

  onLoad() {
    this.setCurrentMonth()
  },

  onShow() {
    this.updateBadge()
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

  async updateBadge() {
    const mode = wx.getStorageSync('bookMode') || 'single'
    let badgeText = '个人账本'
    let badgeIcon = '🙋'
    let memberCount = 1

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
            memberCount = firstBook.members.length
            badgeText = `${memberCount}人${mode === 'family' ? '家庭' : '共享'}`
            badgeIcon = mode === 'family' ? '👨‍👩‍👧' : '💑'
          }
        }
      } catch (e) {
        console.error('加载共享账本信息失败', e)
        badgeText = mode === 'family' ? '家庭模式' : '情侣模式'
        badgeIcon = mode === 'family' ? '👨‍👩‍👧' : '💑'
      }
    }

    this.setData({
      familyBadgeText: badgeText,
      badgeIcon,
      _memberCount: memberCount,
    })
  },

  getMemberCount(): number {
    return (this.data as any)._memberCount || 1
  },

  async loadAllData() {
    if (!app.globalData.userInfo) return
    this.setData({ loading: true })
    try {
      await Promise.all([
        this.loadOverview(),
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
        const income = stats.totalIncome || 0
        const expense = stats.totalExpense || 0
        const balance = income - expense
        let balanceText = '暂无数据'
        if (expense > 0 || income > 0) {
          balanceText = balance >= 0 ? '预算结余健康' : '支出超出收入'
        }
        const memberCount = this.getMemberCount()
        const avg = memberCount > 0 ? expense / memberCount : expense
        this.setData({
          totalIncome: formatAmount(income),
          totalExpense: formatAmount(expense),
          totalExpenseNum: expense,
          avgPerPerson: formatAmount(avg),
          balanceText,
        })
      }
    } catch (e) {
      console.error('加载概览失败', e)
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
            categoryIcon: resolveCategoryIcon(item.categoryIcon),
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

  async confirmPending(e: any) {
    const id = e.currentTarget.dataset.id
    const bookId = e.currentTarget.dataset.bookId

    if (!bookId) {
      wx.showToast({ title: '账本信息缺失', icon: 'none' })
      return
    }

    this.setData({ loading: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'share_confirmRecord',
        data: { bookId, recordId: id, action: 'confirm' },
      })
      const res = result.result as any
      if (res.code === 0) {
        const records = this.data.pendingRecords.filter((r: any) => r._id !== id)
        this.setData({ pendingRecords: records })
        wx.showToast({ title: '已确认', icon: 'success' })
      } else {
        wx.showToast({ title: res.message || '确认失败', icon: 'none' })
      }
    } catch (e) {
      console.error('确认记录失败', e)
      wx.showToast({ title: '确认失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  goToDetail(e: any) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/record/detail/detail?id=${id}` })
  },

  onShareAppMessage() {
    return getDefaultShareMessage()
  },
})
