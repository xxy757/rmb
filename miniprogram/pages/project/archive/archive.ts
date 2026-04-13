Page({
  data: {
    archivedProjects: [] as any[],
    loading: false,
  },

  onLoad() {
    this.loadArchived()
  },

  onShow() {
    this.loadArchived()
  },

  async loadArchived() {
    this.setData({ loading: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'project_archive',
        data: { action: 'list', filter: 'archived' },
      })
      const res = result.result as any
      if (res.code === 0) {
        this.setData({ archivedProjects: res.data || [] })
      }
    } catch (e) {
      console.error('加载归档项目失败', e)
    } finally {
      this.setData({ loading: false })
    }
  },

  async onRestore(e: any) {
    const id = e.currentTarget.dataset.id
    try {
      const result = await wx.cloud.callFunction({
        name: 'project_archive',
        data: { projectId: id, action: 'restore' },
      })
      const res = result.result as any
      if (res.code === 0) {
        wx.showToast({ title: '已恢复', icon: 'success' })
        this.loadArchived()
      } else {
        wx.showToast({ title: res.message || '恢复失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '恢复失败', icon: 'none' })
    }
  },

  goToDashboard(e: any) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: '/pages/project/dashboard/dashboard?projectId=' + id })
  },
})