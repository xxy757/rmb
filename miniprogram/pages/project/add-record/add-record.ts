import { formatDate } from '../../../utils/date'

Page({
  data: {
    projectId: '',
    amount: 0,
    recordType: 'expense' as string,
    selectedCategory: '',
    selectedCategoryName: '',
    selectedDate: '',
    note: '',
    isPaid: false,
    categories: [] as any[],
    submitting: false,
    recordTypes: [
      { value: 'expense', label: '支出' },
      { value: 'income', label: '收入' },
      { value: 'receivable', label: '应收' },
      { value: 'payable', label: '应付' },
    ],
  },

  onLoad(options: any) {
    if (options.projectId) {
      this.setData({ projectId: options.projectId })
    }
    this.setData({ selectedDate: formatDate(new Date()) })
    this.loadCategories()
  },

  async loadCategories() {
    const app = getApp<IAppOption>()
    const cached = app.getCategories()
    if (cached.length > 0) {
      this.setData({ categories: cached })
    }

    try {
      await app.refreshCategoriesFromCloud()
      const refreshed = app.getCategories()
      if (refreshed.length > 0) {
        this.setData({ categories: refreshed })
      }
    } catch (e) {
      console.error('加载分类失败', e)
      if (this.data.categories.length === 0) {
        wx.showToast({ title: '分类加载失败，请检查网络', icon: 'none', duration: 3000 })
      }
    }
  },

  switchType(e: any) {
    this.setData({ recordType: e.currentTarget.dataset.type })
  },

  onAmountChange(e: any) {
    this.setData({ amount: parseFloat(e.detail.value) || 0 })
  },

  onCategorySelect(e: any) {
    this.setData({
      selectedCategory: e.detail.categoryId,
      selectedCategoryName: e.detail.categoryName,
    })
  },

  onDateChange(e: any) {
    this.setData({ selectedDate: e.detail.value })
  },

  onNoteInput(e: any) {
    this.setData({ note: e.detail.value })
  },

  togglePaid() {
    this.setData({ isPaid: !this.data.isPaid })
  },

  async onSubmit() {
    if (this.data.submitting) return
    if (!this.data.amount || this.data.amount <= 0) {
      wx.showToast({ title: '请输入金额', icon: 'none' })
      return
    }
    if (!this.data.selectedCategory) {
      wx.showToast({ title: '请选择分类', icon: 'none' })
      return
    }

    this.setData({ submitting: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'project_addRecord',
        data: {
          projectId: this.data.projectId,
          type: this.data.recordType,
          amount: this.data.amount,
          categoryId: this.data.selectedCategory,
          categoryName: this.data.selectedCategoryName,
          isPaid: this.data.isPaid,
          date: this.data.selectedDate,
          note: this.data.note,
        },
      })
      const res = result.result as any
      if (res.code === 0) {
        wx.showToast({ title: '保存成功', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 1500)
      } else {
        wx.showToast({ title: res.message || '保存失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      this.setData({ submitting: false })
    }
  },
})
