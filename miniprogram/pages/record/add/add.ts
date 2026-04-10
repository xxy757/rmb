const app = getApp<IAppOption>()
import { formatDate } from '../../../utils/date'

Page({
  data: {
    amount: 0,
    recordType: 'expense' as 'expense' | 'income',
    selectedCategory: '',
    selectedCategoryName: '',
    selectedCategoryIcon: '',
    selectedDate: '',
    account: 'cash',
    accountLabel: '现金',
    accountIndex: 2,
    accountOptions: [
      { value: 'wechat', label: '微信' },
      { value: 'alipay', label: '支付宝' },
      { value: 'cash', label: '现金' },
      { value: 'bank_card', label: '银行卡' },
      { value: 'other', label: '其他' },
    ],
    note: '',
    categories: [] as any[],
    showKeyboard: false,
    submitting: false,
  },

  onLoad() {
    const today = formatDate(new Date())
    this.setData({ selectedDate: today })
    this.loadCategories()
  },

  onShow() {
    this.setData({ showKeyboard: true })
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

  onAmountChange(e: any) {
    this.setData({ amount: e.detail.value })
  },

  onAmountConfirm(e: any) {
    this.setData({ amount: e.detail.value, showKeyboard: false })
  },

  onSetToday() {
    this.setData({ selectedDate: formatDate(new Date()) })
  },

  switchType(e: any) {
    const type = e.currentTarget.dataset.type
    this.setData({ recordType: type })
  },

  onTypeChange(e: any) {
    this.setData({
      recordType: e.detail.type,
      selectedCategory: '',
      selectedCategoryName: '',
    })
  },

  onCategorySelect(e: any) {
    this.setData({
      selectedCategory: e.detail.categoryId,
      selectedCategoryName: e.detail.categoryName,
      selectedCategoryIcon: e.detail.categoryIcon,
    })
  },

  showDatePicker() {
    this.selectComponent('#datePicker') as any
  },

  onDateChange(e: any) {
    this.setData({ selectedDate: e.detail.value })
  },

  showAccountPicker() {
    this.selectComponent('#accountPicker') as any
  },

  onAccountChange(e: any) {
    const idx = e.detail.value
    const option = this.data.accountOptions[idx]
    this.setData({
      accountIndex: idx,
      account: option.value,
      accountLabel: option.label,
    })
  },

  onNoteInput(e: any) {
    this.setData({ note: e.detail.value })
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
        name: 'record_add',
        data: {
          type: this.data.recordType,
          amount: this.data.amount,
          categoryId: this.data.selectedCategory,
          categoryName: this.data.selectedCategoryName,
          categoryIcon: this.data.selectedCategoryIcon,
          account: this.data.account,
          date: this.data.selectedDate,
          note: this.data.note,
        },
      })

      const res = result.result as any
      if (res.code === 0) {
        wx.showToast({ title: '保存成功', icon: 'success' })
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      } else {
        wx.showToast({ title: res.message || '保存失败', icon: 'none' })
      }
    } catch (e) {
      console.error('保存失败', e)
      wx.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      this.setData({ submitting: false })
    }
  },
})
