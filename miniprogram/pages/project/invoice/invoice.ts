Page({
  data: {
    projectId: '',
    startDate: '',
    endDate: '',
    report: null as any,
    loading: false,
    generating: false,
  },

  onLoad(options: any) {
    if (options.projectId) {
      this.setData({ projectId: options.projectId })
    }
    const now = new Date()
    const startOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    this.setData({ startDate: startOfMonth, endDate: today })
  },

  onStartDateChange(e: any) {
    this.setData({ startDate: e.detail.value })
  },

  onEndDateChange(e: any) {
    this.setData({ endDate: e.detail.value })
  },

  async onGenerate() {
    if (!this.data.startDate || !this.data.endDate) {
      wx.showToast({ title: '请选择日期范围', icon: 'none' })
      return
    }

    this.setData({ generating: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'project_generateInvoice',
        data: {
          projectId: this.data.projectId,
          startDate: this.data.startDate,
          endDate: this.data.endDate,
        },
      })
      const res = result.result as any
      if (res.code === 0) {
        this.setData({ report: res.data })
      } else {
        wx.showToast({ title: res.message || '生成失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '生成失败', icon: 'none' })
    } finally {
      this.setData({ generating: false })
    }
  },

  onExport() {
    wx.showToast({ title: '导出功能开发中', icon: 'none' })
  },
})
