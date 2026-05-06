import { formatAmount } from '../../../utils/number'

Page({
  data: {
    budgets: [] as any[],
    totalBudget: '0.00',
    totalSpent: '0.00',
    totalRemain: '0.00',
    isOverBudget: false,
    totalPercent: 0,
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
        name: 'budget_manage',
        data: { action: 'list' },
      })
      const res = result.result as any
      if (res.code === 0) {
        const rawBudgets = (res.data || []).map((b: any) => {
          const pct = b.budget > 0 ? (b.spent / b.budget * 100) : 0
          b.percentText = pct.toFixed(1)
          b.remainAmount = formatAmount(Math.abs(b.budget - b.spent))
          b.spentFormatted = formatAmount(b.spent)
          b.budgetFormatted = formatAmount(b.budget)
          b.isOver = b.spent > b.budget
          b.progressWidth = Math.min(pct, 100)
          return b
        })
        const totalBudgetNum = rawBudgets.reduce((sum: number, b: any) => sum + (b.budget || 0), 0)
        const totalSpentNum = rawBudgets.reduce((sum: number, b: any) => sum + (b.spent || 0), 0)
        const remain = totalBudgetNum - totalSpentNum
        this.setData({
          budgets: rawBudgets,
          totalBudget: formatAmount(totalBudgetNum),
          totalSpent: formatAmount(totalSpentNum),
          totalRemain: formatAmount(Math.abs(remain)),
          isOverBudget: remain < 0,
          totalPercent: totalBudgetNum > 0 ? Math.min(Math.round(totalSpentNum / totalBudgetNum * 100), 100) : 0,
        })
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
