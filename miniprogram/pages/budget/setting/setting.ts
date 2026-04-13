Page({
  data: {
    categoryId: '',
    categories: [] as any[],
    budgetSettings: {} as any,
    loading: false,
    saving: false,
    enableBudgetAlert: true,
  },

  onLoad(options: any) {
    if (options.categoryId) {
      this.setData({ categoryId: options.categoryId })
    }
    this.loadCategories()
  },

  async loadCategories() {
    this.setData({ loading: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'category_manage',
        data: { action: 'list' },
      })
      const res = result.result as any
      if (res.code === 0) {
        const categories = (res.data || []).filter((c: any) => c.type === 'expense')
        this.setData({ categories })
      }
    } catch (e) {
      console.error('加载分类失败', e)
    } finally {
      this.setData({ loading: false })
    }
  },

  onBudgetInput(e: any) {
    const id = e.currentTarget.dataset.id
    this.setData({ ['budgetSettings.' + id]: e.detail.value })
  },

  toggleAlert() {
    this.setData({ enableBudgetAlert: !this.data.enableBudgetAlert })
  },

  async onSave() {
    this.setData({ saving: true })
    try {
      const settings: any = {}
      for (const [key, value] of Object.entries(this.data.budgetSettings)) {
        if (value && parseFloat(value as string) > 0) {
          settings[key] = parseFloat(value as string)
        }
      }
      wx.setStorageSync('budget_settings', settings)
      wx.setStorageSync('budget_alert_enabled', this.data.enableBudgetAlert)
      wx.showToast({ title: '保存成功', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 1500)
    } catch (e) {
      wx.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },
})