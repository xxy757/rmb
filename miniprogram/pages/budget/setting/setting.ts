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
    this.loadExistingBudgets()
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

  async loadExistingBudgets() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'budget_manage',
        data: { action: 'list' },
      })
      const res = result.result as any
      if (res.code === 0) {
        const settings: any = {}
        for (const b of res.data || []) {
          if (b.budget > 0) {
            settings[b.categoryId] = b.budget
          }
        }
        this.setData({ budgetSettings: settings })
      }
    } catch (e) {
      console.error('加载现有预算失败', e)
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
      const deletePromises: any[] = []
      const savePromises: any[] = []

      for (const [key, value] of Object.entries(this.data.budgetSettings)) {
        if (value && parseFloat(value as string) > 0) {
          settings[key] = parseFloat(value as string)
        } else {
          deletePromises.push(
            wx.cloud.callFunction({
              name: 'budget_manage',
              data: { action: 'delete', data: { categoryId: key } },
            })
          )
        }
      }

      for (const [categoryId, amount] of Object.entries(settings)) {
        const category = this.data.categories.find((c: any) => c._id === categoryId || c.id === categoryId)
        savePromises.push(
          wx.cloud.callFunction({
            name: 'budget_manage',
            data: {
              action: 'save',
              data: {
                categoryId,
                amount,
                categoryName: category?.name || category?.categoryName || '',
                categoryIcon: category?.icon || '',
              },
            },
          })
        )
      }

      const results = await Promise.allSettled([...deletePromises, ...savePromises])
      const failures = results.filter(r => r.status === 'rejected')
      if (failures.length > 0) {
        console.error('部分预算操作失败', failures)
      }

      wx.setStorageSync('budget_settings', settings)
      wx.setStorageSync('budget_alert_enabled', this.data.enableBudgetAlert)

      wx.showToast({ title: '保存成功', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 1500)
    } catch (e) {
      console.error('保存预算失败', e)
      wx.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },
})
