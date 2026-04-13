Page({
  data: {
    templates: [] as any[],
    loading: false,
    page: 1,
    hasMore: true,
  },

  onLoad() {
    this.loadTemplates()
  },

  onPullDownRefresh() {
    this.setData({ page: 1, hasMore: true, templates: [] })
    this.loadTemplates().then(() => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadTemplates()
    }
  },

  async loadTemplates() {
    if (this.data.loading) return
    this.setData({ loading: true })

    try {
      const result = await wx.cloud.callFunction({
        name: 'voice_getTemplates',
        data: { page: this.data.page, pageSize: 20 },
      })
      const res = result.result as any
      if (res.code === 0) {
        const list = res.data.list || []
        this.setData({
          templates: [...this.data.templates, ...list],
          hasMore: list.length >= 20,
          page: this.data.page + 1,
        })
      }
    } catch (e) {
      console.error('加载模板失败', e)
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  async onDeleteTemplate(e: any) {
    const id = e.currentTarget.dataset.id
    const res = await wx.showModal({
      title: '确认删除',
      content: '删除后将无法恢复，确定要删除吗？',
    })
    if (!res.confirm) return

    try {
      const result = await wx.cloud.callFunction({
        name: 'voice_saveTemplate',
        data: { action: 'delete', templateId: id },
      })
      const resp = result.result as any
      if (resp.code === 0) {
        wx.showToast({ title: '已删除', icon: 'success' })
        this.setData({ page: 1, templates: [], hasMore: true })
        this.loadTemplates()
      }
    } catch (e) {
      wx.showToast({ title: '删除失败', icon: 'none' })
    }
  },

  onUseTemplate(e: any) {
    const template = e.currentTarget.dataset.item
    if (template && template.parsed) {
      const pages = getCurrentPages()
      if (pages.length > 1) {
        const prevPage = pages[pages.length - 2] as any
        if (prevPage.setData) {
          prevPage.setData({
            inputText: template.phrase,
            showResult: true,
            amount: template.parsed.amount || 0,
            recordType: template.parsed.type || 'expense',
            note: template.parsed.note || template.phrase,
            selectedCategory: template.parsed.categoryId || '',
            selectedCategoryName: template.parsed.categoryName || '',
            parsedResult: template.parsed,
          })
        }
      }
      wx.navigateBack()
    }
  },
})
