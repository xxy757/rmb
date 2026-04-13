Page({
  data: {
    budgets: [] as any[],
    totalBudget: 0,
    totalSpent: 0,
    loading: false,
  },

  onLoad() {
    this.loadBudgets()
  },

  onShow() {
    this.loadBudgets()
  },

  async loadBudgets() {
    this.setData({ loading: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'record_getStats',
        data: { action: 'budgets' },
      })
      const res = result.result as any
      if (res.code === 0) {
        const budgets = (res.data || []).map((b: any) => {
          const pct = b.budget > 0 ? (b.spent / b.budget * 100) : 0
          b.percentText = pct.toFixed(1)
          b.remainAmount = b.spent > b.budget ? (b.spent - b.budget) : (b.budget - b.spent)
          b.isOver = b.spent > b.budget
          return b
        })
        const totalBudget = budgets.reduce((sum: number, b: any) => sum + (b.budget || 0), 0)
        const totalSpent = budgets.reduce((sum: number, b: any) => sum + (b.spent || 0), 0)
        this.setData({ budgets, totalBudget, totalSpent })
      }
    } catch (e) {
      console.error('加载预算失败', e)
    } finally {
      this.setData({ loading: false })
    }
  },

  goToSetting(e: any) {
    const id = e.currentTarget.dataset.id || ''
    wx.navigateTo({ url: '/pages/budget/setting/setting?categoryId=' + id })
  },

  goToSettingPage() {
    wx.navigateTo({ url: '/pages/budget/setting/setting' })
  },
})