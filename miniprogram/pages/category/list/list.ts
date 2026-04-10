Page({
  data: {
    activeType: 'expense' as 'expense' | 'income',
    categories: [] as any[],
  },

  onLoad() {
    this.loadCategories()
  },

  onShow() {
    this.loadCategories()
  },

  async loadCategories() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'category_manage',
        data: { action: 'list', type: this.data.activeType },
      })
      const res = result.result as any
      if (res.code === 0) {
        this.setData({ categories: res.data })
      }
    } catch (e) {
      console.error('加载分类失败', e)
    }
  },

  switchType(e: any) {
    this.setData({ activeType: e.currentTarget.dataset.type })
    this.loadCategories()
  },

  goEdit(e: any) {
    const id = e.currentTarget.dataset.id
    const isDefault = e.currentTarget.dataset.default
    if (isDefault) {
      wx.showToast({ title: '默认分类不可编辑', icon: 'none' })
      return
    }
    wx.navigateTo({ url: `/pages/category/edit/edit?id=${id}` })
  },

  goAdd() {
    wx.navigateTo({ url: `/pages/category/edit/edit?type=${this.data.activeType}` })
  },
})
