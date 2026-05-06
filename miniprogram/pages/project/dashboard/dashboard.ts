Page({
  data: {
    projectId: '',
    project: null as any,
    stats: null as any,
    recentRecords: [] as any[],
    loading: false,
  },

  onLoad(options: any) {
    if (options.projectId) {
      this.setData({ projectId: options.projectId })
    }
  },

  onShow() {
    this.loadDashboard()
  },

  async loadDashboard() {
    this.setData({ loading: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'project_getDashboard',
        data: {
          projectId: this.data.projectId,
        },
      })
      const res = result.result as any
      if (res.code === 0) {
        const stats = res.data.stats
        if (stats) {
          stats.budgetProgressWidth = Math.min(stats.budgetPercent || 0, 100)
          stats.isOverBudget = (stats.budgetPercent || 0) > 100
        }
        this.setData({
          project: res.data.project,
          stats,
          recentRecords: res.data.recentRecords || [],
        })
      }
    } catch (e) {
      console.error('加载仪表盘失败', e)
    } finally {
      this.setData({ loading: false })
    }
  },

  goToAddRecord() {
    wx.navigateTo({ url: `/pages/project/add-record/add-record?projectId=${this.data.projectId}` })
  },

  goToInvoice() {
    wx.navigateTo({ url: `/pages/project/invoice/invoice?projectId=${this.data.projectId}` })
  },

  goToSettings() {
    wx.navigateTo({ url: `/pages/project/settings/settings?projectId=${this.data.projectId}` })
  },

  async onArchive() {
    const res = await wx.showModal({
      title: '归档项目',
      content: '归档后项目将变为只读，确定要归档吗？',
    })
    if (!res.confirm) return

    try {
      const result = await wx.cloud.callFunction({
        name: 'project_archive',
        data: { projectId: this.data.projectId, action: 'archive' },
      })
      const resp = result.result as any
      if (resp.code === 0) {
        wx.showToast({ title: '已归档', icon: 'success' })
        this.loadDashboard()
      } else {
        wx.showToast({ title: resp.message || '操作失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '操作失败', icon: 'none' })
    }
  },
})
