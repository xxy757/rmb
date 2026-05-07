Page({
  data: {
    bookId: '',
    book: null as any,
    records: [] as any[],
    stats: null as any,
    loading: false,
    activeTab: 'records' as 'records' | 'stats',
  },

  onLoad(options: any) {
    if (options.bookId) {
      this.setData({ bookId: options.bookId })
      this.loadAll()
    }
  },

  onShow() {
    if (this.data.bookId) this.loadAll()
  },

  async loadAll() {
    this.setData({ loading: true })
    try {
      await Promise.all([
        this.loadBookInfo(),
        this.loadRecords(),
        this.loadStats(),
      ])
    } finally {
      this.setData({ loading: false })
    }
  },

  async loadBookInfo() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'share_getStatistics',
        data: { bookId: this.data.bookId },
      })
      const res = result.result as any
      if (res.code === 0) {
        this.setData({ book: res.data.book, stats: res.data.stats })
      }
    } catch (e) {
      console.error('加载账本信息失败', e)
    }
  },

  async loadRecords() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'share_getStatistics',
        data: { bookId: this.data.bookId, action: 'records' },
      })
      const res = result.result as any
      if (res.code === 0) {
        this.setData({ records: res.data || [] })
      }
    } catch (e) {
      console.error('加载记录失败', e)
    }
  },

  async loadStats() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'share_getStatistics',
        data: { bookId: this.data.bookId },
      })
      const res = result.result as any
      if (res.code === 0) {
        this.setData({ stats: res.data })
      }
    } catch (e) {
      console.error('加载统计失败', e)
    }
  },

  switchTab(e: any) {
    this.setData({ activeTab: e.currentTarget.dataset.tab })
  },

  goToAddRecord() {
    wx.navigateTo({ url: `/pages/share/add-record/add-record?bookId=${this.data.bookId}` })
  },

  goToPending() {
    wx.navigateTo({ url: `/pages/share/pending/pending?bookId=${this.data.bookId}` })
  },

  goToSettlement() {
    wx.navigateTo({ url: `/pages/share/settlement/settlement?bookId=${this.data.bookId}` })
  },

  goToMembers() {
    wx.navigateTo({ url: `/pages/share/members/members?bookId=${this.data.bookId}` })
  },

  onCopyInviteCode() {
    if (this.data.book) {
      wx.setClipboardData({
        data: this.data.book.inviteCode,
        success: () => wx.showToast({ title: '已复制邀请码', icon: 'success' }),
      })
    }
  },

  onShareAppMessage() {
    const book = this.data.book
    if (!book) {
      return {
        title: '邀请你一起记账',
        path: '/pages/share/list/list',
        imageUrl: '/assets/share-cover.png',
      }
    }
    return {
      title: `邀请你加入「${book.name}」一起记账`,
      path: `/pages/share/list/list?inviteCode=${book.inviteCode}`,
      imageUrl: '/assets/share-cover.png',
    }
  },
})
