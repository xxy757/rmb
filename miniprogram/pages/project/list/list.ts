Page({
  data: {
    projects: [] as any[],
    loading: false,
    showCreateModal: false,
    newProjectName: '',
    newProjectType: 'travel' as string,
    selectedTypeLabel: '旅行',
    newProjectBudget: '',
    creating: false,
    activeFilter: 'active' as 'active' | 'archived' | 'all',
    projectTypes: [
      { value: 'travel', label: '旅行' },
      { value: 'renovation', label: '装修' },
      { value: 'event', label: '活动' },
      { value: 'daily', label: '日常' },
      { value: 'other', label: '其他' },
    ],
  },

  onLoad() {
    this.loadProjects()
  },

  onShow() {
    this.loadProjects()
  },

  onPullDownRefresh() {
    this.loadProjects().then(() => wx.stopPullDownRefresh())
  },

  async loadProjects() {
    this.setData({ loading: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'project_archive',
        data: { action: 'list', filter: this.data.activeFilter },
      })
      const res = result.result as any
      if (res.code === 0) {
        this.setData({ projects: res.data || [] })
      }
    } catch (e) {
      console.error('加载项目列表失败', e)
    } finally {
      this.setData({ loading: false })
    }
  },

  onFilterChange(e: any) {
    this.setData({ activeFilter: e.currentTarget.dataset.filter })
    this.loadProjects()
  },

  showCreate() {
    this.setData({ showCreateModal: true, newProjectName: '', newProjectBudget: '' })
  },

  hideCreate() {
    this.setData({ showCreateModal: false })
  },

  onNameInput(e: any) {
    this.setData({ newProjectName: e.detail.value })
  },

  onTypeChange(e: any) {
    const idx = e.detail.value
    const t = this.data.projectTypes[idx]
    this.setData({ newProjectType: t.value, selectedTypeLabel: t.label })
  },

  onBudgetInput(e: any) {
    this.setData({ newProjectBudget: e.detail.value })
  },

  async onCreateProject() {
    const name = this.data.newProjectName.trim()
    if (!name) {
      wx.showToast({ title: '请输入项目名称', icon: 'none' })
      return
    }

    this.setData({ creating: true })
    try {
      const data: any = {
        name,
        type: this.data.newProjectType,
        startDate: new Date().toISOString().split('T')[0],
      }
      if (this.data.newProjectBudget) {
        const budget = parseFloat(this.data.newProjectBudget)
        if (isNaN(budget) || budget < 0) {
          wx.showToast({ title: '预算金额无效', icon: 'none' })
          this.setData({ creating: false })
          return
        }
        data.totalBudget = budget
      }

      const result = await wx.cloud.callFunction({
        name: 'project_create',
        data,
      })
      const res = result.result as any
      if (res.code === 0) {
        wx.showToast({ title: '创建成功', icon: 'success' })
        this.setData({ showCreateModal: false })
        this.loadProjects()
      } else {
        wx.showToast({ title: res.message || '创建失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '创建失败', icon: 'none' })
    } finally {
      this.setData({ creating: false })
    }
  },

  goToDashboard(e: any) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/project/dashboard/dashboard?projectId=${id}` })
  },
})
