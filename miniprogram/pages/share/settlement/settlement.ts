Page({
  data: {
    bookId: '',
    period: '',
    settlements: [] as any[],
    currentSettlement: null as any,
    loading: false,
    calculating: false,
    items: [] as any[],
  },

  onLoad(options: any) {
    if (options.bookId) {
      this.setData({ bookId: options.bookId })
    }
    const now = new Date()
    const period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    this.setData({ period })
    this.loadSettlements()
  },

  onPeriodChange(e: any) {
    this.setData({ period: e.detail.value })
    this.loadSettlements()
  },

  async loadSettlements() {
    this.setData({ loading: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'share_calculateSettlement',
        data: { bookId: this.data.bookId, period: this.data.period, action: 'history' },
      })
      const res = result.result as any
      if (res.code === 0) {
        this.setData({
          settlements: res.data.history || [],
          currentSettlement: res.data.current || null,
          items: res.data.current ? res.data.current.items || [] : [],
        })
      }
    } catch (e) {
      console.error('加载结算失败', e)
    } finally {
      this.setData({ loading: false })
    }
  },

  async onCalculate() {
    this.setData({ calculating: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'share_calculateSettlement',
        data: { bookId: this.data.bookId, period: this.data.period },
      })
      const res = result.result as any
      if (res.code === 0) {
        wx.showToast({ title: '计算完成', icon: 'success' })
        this.setData({
          currentSettlement: res.data,
          items: res.data.items || [],
        })
      } else {
        wx.showToast({ title: res.message || '计算失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '计算失败', icon: 'none' })
    } finally {
      this.setData({ calculating: false })
    }
  },

  async onMarkPaid(e: any) {
    const index = e.currentTarget.dataset.index
    try {
      const result = await wx.cloud.callFunction({
        name: 'share_markPaid',
        data: { settlementId: this.data.currentSettlement._id, itemIndex: index },
      })
      const res = result.result as any
      if (res.code === 0) {
        wx.showToast({ title: '已标记', icon: 'success' })
        this.loadSettlements()
      } else {
        wx.showToast({ title: res.message || '操作失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '操作失败', icon: 'none' })
    }
  },
})
