import { formatDate, getRelativeTimeLabel } from '../../../utils/date'
import { formatAmount } from '../../../utils/number'
import { resolveCategoryIcon } from '../../../constants/category'
import { getDefaultShareMessage } from '../../../utils/share'

interface IDayGroup {
  date: string
  label: string
  records: any[]
  income: number
  expense: number
}

Page({
  data: {
    records: [] as any[],
    groupedRecords: [] as IDayGroup[],
    currentMonth: '',
    displayMonth: '',
    monthIncome: '0.00',
    monthExpense: '0.00',
    monthBalance: '0.00',
    familyBadgeText: '个人账本',
    badgeIcon: '🙋',
    keyword: '',
    filterType: 'all',
    page: 1,
    pageSize: 50,
    hasMore: true,
    loading: false,
  },

  onLoad() {
    const now = new Date()
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    this.setData({
      currentMonth: month,
      displayMonth: `${now.getFullYear()}年${now.getMonth() + 1}月`,
    })
  },

  onShow() {
    this.updateBadge()
    this.refreshList()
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

  onPullDownRefresh() {
    this.refreshList().then(() => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadMore()
    }
  },

  async refreshList() {
    this.setData({ page: 1, hasMore: true, records: [] })
    await this.loadRecords()
    this.loadMonthStats()
  },

  async loadRecords() {
    if (this.data.loading) return
    this.setData({ loading: true })

    try {
      const params: Record<string, any> = {
        page: this.data.page,
        pageSize: this.data.pageSize,
        month: this.data.currentMonth,
      }

      if (this.data.filterType !== 'all') {
        params.type = this.data.filterType
      }
      if (this.data.keyword) {
        params.keyword = this.data.keyword
      }

      const result = await wx.cloud.callFunction({
        name: 'record_list',
        data: params,
      })

      const res = result.result as any
      if (res.code === 0) {
        const newRecords = res.data.list.map((r: any) => ({
          ...r,
          amountFormatted: formatAmount(r.amount),
          categoryIcon: resolveCategoryIcon(r.categoryIcon),
        }))

        const allRecords = this.data.page === 1
          ? newRecords
          : [...this.data.records, ...newRecords]

        this.setData({
          records: allRecords,
          hasMore: newRecords.length === this.data.pageSize,
        })

        this.groupRecords(allRecords)
      }
    } catch (e) {
      console.error('加载记录失败', e)
    } finally {
      this.setData({ loading: false })
    }
  },

  async loadMonthStats() {
    try {
      const [year, month] = this.data.currentMonth.split('-').map(Number)
      const lastDay = new Date(year, month, 0).getDate()
      const startDate = `${year}-${String(month).padStart(2, '0')}-01`
      const endDate = `${year}-${String(month).padStart(2, '0')}-${lastDay}`

      const result = await wx.cloud.callFunction({
        name: 'record_getStats',
        data: { startDate, endDate },
      })
      const res = result.result as any
      if (res.code === 0) {
        const d = res.data
        this.setData({
          monthIncome: formatAmount(d.totalIncome),
          monthExpense: formatAmount(d.totalExpense),
          monthBalance: formatAmount(d.balance),
        })
      }
    } catch (e) {
      console.error('加载统计失败', e)
    }
  },

  groupRecords(records: any[]) {
    const groupMap = new Map<string, IDayGroup>()

    for (const record of records) {
      const date = record.date
      if (!groupMap.has(date)) {
        groupMap.set(date, {
          date,
          label: getRelativeTimeLabel(date),
          records: [],
          income: 0,
          expense: 0,
        })
      }
      const group = groupMap.get(date)!
      group.records.push(record)
      if (record.type === 'income') {
        group.income += record.amount
      } else {
        group.expense += record.amount
      }
    }

    const grouped = Array.from(groupMap.values()).sort((a, b) => b.date.localeCompare(a.date))
    grouped.forEach(g => {
      g.expense = Math.round(g.expense * 100) / 100
      g.income = Math.round(g.income * 100) / 100
    })
    this.setData({ groupedRecords: grouped })
  },

  async loadMore() {
    this.setData({ page: this.data.page + 1 })
    await this.loadRecords()
  },

  onSearchInput(e: any) {
    this.setData({ keyword: e.detail.value })
  },

  onSearch() {
    this.refreshList()
  },

  setFilter(e: any) {
    this.setData({ filterType: e.currentTarget.dataset.type })
    this.refreshList()
  },

  showMonthPicker() {
  },

  onMonthChange(e: any) {
    const val = e.detail.value
    const [y, m] = val.split('-').map(Number)
    this.setData({
      currentMonth: val,
      displayMonth: `${y}年${m}月`,
    })
    this.refreshList()
  },

  goToDetail(e: any) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/record/detail/detail?id=${id}` })
  },

  goToAdd() {
    wx.switchTab({ url: '/pages/record/add/add' })
  },

  onShareAppMessage() {
    return getDefaultShareMessage()
  },
})
