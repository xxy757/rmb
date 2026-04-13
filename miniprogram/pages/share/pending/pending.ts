Page({
  data: {
    bookId: '',
    pendingRecords: [] as any[],
    loading: false,
  },

  onLoad(options: any) {
    if (options.bookId) {
      this.setData({ bookId: options.bookId })
    }
  },

  onShow() {
    this.loadPendingRecords()
  },

  async loadPendingRecords() {
    this.setData({ loading: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'share_getStatistics',
        data: { bookId: this.data.bookId, action: 'pendingRecords' },
      })
      const res = result.result as any
      if (res.code === 0) {
        this.setData({ pendingRecords: res.data || [] })
      }
    } catch (e) {
      console.error('加载待确认记录失败', e)
    } finally {
      this.setData({ loading: false })
    }
  },

  async onConfirm(e: any) {
    const id = e.currentTarget.dataset.id
    try {
      const result = await wx.cloud.callFunction({
        name: 'share_confirmRecord',
        data: { recordId: id, action: 'confirmed' },
      })
      const res = result.result as any
      if (res.code === 0) {
        wx.showToast({ title: '已确认', icon: 'success' })
        this.loadPendingRecords()
      } else {
        wx.showToast({ title: res.message || '操作失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '操作失败', icon: 'none' })
    }
  },

  async onDispute(e: any) {
    const id = e.currentTarget.dataset.id
    const res = await wx.showModal({
      title: '争议',
      content: '确定对此记录提出争议吗？',
    })
    if (!res.confirm) return

    try {
      const result = await wx.cloud.callFunction({
        name: 'share_confirmRecord',
        data: { recordId: id, action: 'disputed' },
      })
      const resp = result.result as any
      if (resp.code === 0) {
        wx.showToast({ title: '已标记争议', icon: 'success' })
        this.loadPendingRecords()
      } else {
        wx.showToast({ title: resp.message || '操作失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '操作失败', icon: 'none' })
    }
  },
})
