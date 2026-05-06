Page({
  data: {
    projectId: '',
    project: null as any,
    projectName: '',
    loading: false,
    saving: false,
  },

  onLoad(options: any) {
    if (options.projectId) {
      this.setData({ projectId: options.projectId })
    }
    this.loadProject()
  },

  async loadProject() {
    this.setData({ loading: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'project_getInfo',
        data: { projectId: this.data.projectId },
      })
      const res = result.result as any
      if (res.code === 0 && res.data.project) {
        const project = res.data.project
        const typeLabels: Record<string, string> = {
          travel: '旅行', renovation: '装修', event: '活动', daily: '日常', other: '其他',
        }
        this.setData({
          project,
          projectName: project.name,
          projectTypeLabel: typeLabels[project.type] || project.type,
        })
      }
    } catch (e) {
      console.error('加载项目信息失败', e)
    } finally {
      this.setData({ loading: false })
    }
  },

  onNameInput(e: any) {
    this.setData({ projectName: e.detail.value })
  },

  async onSaveName() {
    this.setData({ saving: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'project_updateName',
        data: {
          projectId: this.data.projectId,
          name: this.data.projectName,
        },
      })
      const res = result.result as any
      if (res.code === 0) {
        wx.showToast({ title: '保存成功', icon: 'success' })
      } else {
        wx.showToast({ title: res.message || '保存失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },

  async onArchive() {
    const res = await wx.showModal({
      title: '归档项目',
      content: '归档后项目变为只读，确定？',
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
        this.loadProject()
      }
    } catch (e) {
      wx.showToast({ title: '操作失败', icon: 'none' })
    }
  },

  async onDelete() {
    const res = await wx.showModal({
      title: '删除项目',
      content: '删除后无法恢复，确定？',
    })
    if (!res.confirm) return
    wx.showToast({ title: '请联系管理员删除', icon: 'none' })
  },
})