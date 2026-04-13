import { formatDate } from '../../../utils/date'

Page({
  data: {
    bookId: '',
    amount: 0,
    recordType: 'expense' as 'expense' | 'income',
    selectedCategory: '',
    selectedCategoryName: '',
    selectedDate: '',
    note: '',
    isCommon: true,
    shareMode: 'average' as 'average' | 'ratio' | 'fixed',
    categories: [] as any[],
    submitting: false,
  },

  onLoad(options: any) {
    if (options.bookId) {
      this.setData({ bookId: options.bookId })
    }
    this.setData({ selectedDate: formatDate(new Date()) })
    this.loadCategories()
  },

  async loadCategories() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'category_manage',
        data: { action: 'list' },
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
    this.setData({ recordType: e.currentTarget.dataset.type })
  },

  onAmountChange(e: any) {
    this.setData({ amount: e.detail.value })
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

  toggleCommon() {
    this.setData({ isCommon: !this.data.isCommon })
  },

  onShareModeChange(e: any) {
    this.setData({ shareMode: e.detail.value })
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
        name: 'share_addRecord',
        data: {
          bookId: this.data.bookId,
          type: this.data.recordType,
          amount: this.data.amount,
          categoryId: this.data.selectedCategory,
          categoryName: this.data.selectedCategoryName,
          isCommon: this.data.isCommon,
          shareMode: this.data.shareMode,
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
