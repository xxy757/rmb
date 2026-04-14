const app = getApp<IAppOption>()
import { formatDate } from '../../../utils/date'

Page({
  data: {
    amount: 0,
    amountStr: '',
    recordType: 'expense' as 'expense' | 'income',
    categories: [] as any[],
    categoryNames: [] as string[],
    categoryIndex: -1,
    selectedCategory: '',
    selectedCategoryName: '',
    selectedCategoryIcon: '',
    payment: 'wechat',
    payerOptions: ['我'] as string[],
    payerIndex: 0,
    note: '',
    autoFocus: true,
    submitting: false,
  },

  onLoad() {
    this.loadCategories()
    this.updatePayerOptions()
  },

  onShow() {
    this.updatePayerOptions()
  },

  async updatePayerOptions() {
    const mode = wx.getStorageSync('bookMode') || 'single'
    const nickname = app.globalData.userInfo?.nickname || app.globalData.userInfo?.nickName || '我'
    let payers: string[] = [nickname]

    if (mode !== 'single') {
      try {
        const result = await wx.cloud.callFunction({
          name: 'share_getStatistics',
          data: { action: 'listBooks' },
        })
        const res = result.result as any
        if (res.code === 0 && res.data && res.data.length > 0) {
          const firstBook = res.data[0]
          if (firstBook && firstBook.members) {
            payers = firstBook.members.map((m: any) => m.nickname || m.userId || '未知成员')
          }
        }
      } catch (e) {
        console.error('加载成员列表失败', e)
      }
    }
    this.setData({ payerOptions: payers, payerIndex: 0 })
  },

  async loadCategories() {
    const cached = app.getCategories()
    if (cached.length > 0) {
      this.setData({
        categories: cached,
        categoryNames: cached.map((c: any) => `${c.icon || ''} ${c.name || c.categoryName || ''}`),
      })
    }

    try {
      await app.refreshCategoriesFromCloud()
      const refreshed = app.getCategories()
      if (refreshed.length > 0) {
        this.setData({
          categories: refreshed,
          categoryNames: refreshed.map((c: any) => `${c.icon || ''} ${c.name || c.categoryName || ''}`),
        })
      }
    } catch (e) {
      console.error('加载分类失败', e)
      if (this.data.categories.length === 0) {
        wx.showToast({ title: '分类加载失败，请检查网络', icon: 'none', duration: 3000 })
      }
    }
  },

  onAmountInput(e: any) {
    const val = e.detail.value
    this.setData({
      amountStr: val,
      amount: parseFloat(val) || 0,
    })
  },

  onCategoryPickerChange(e: any) {
    const idx = parseInt(e.detail.value)
    const cat = this.data.categories[idx]
    if (cat) {
      this.setData({
        categoryIndex: idx,
        selectedCategory: cat._id || cat.id || String(idx),
        selectedCategoryName: cat.name || cat.categoryName || '',
        selectedCategoryIcon: cat.icon || '',
      })
    }
  },

  onPaymentChange(e: any) {
    this.setData({ payment: e.currentTarget.dataset.value })
  },

  onPayerChange(e: any) {
    this.setData({ payerIndex: parseInt(e.detail.value) })
  },

  onNoteInput(e: any) {
    this.setData({ note: e.detail.value })
  },

  async onSubmit() {
    if (this.data.submitting) return

    const amount = this.data.amount
    if (!amount || amount <= 0) {
      wx.showToast({ title: '请输入金额', icon: 'none' })
      return
    }
    if (!this.data.selectedCategory) {
      if (this.data.categories.length === 0) {
        wx.showToast({ title: '分类未加载，请返回重试', icon: 'none', duration: 3000 })
      } else {
        wx.showToast({ title: '请选择分类', icon: 'none' })
      }
      return
    }

    this.setData({ submitting: true })

    try {
      const payerName = this.data.payerOptions[this.data.payerIndex] || '我'
      const paymentLabel = this.data.payment === 'wechat' ? '微信' : this.data.payment === 'alipay' ? '支付宝' : '银行卡'

      const result = await wx.cloud.callFunction({
        name: 'record_add',
        data: {
          type: this.data.recordType,
          amount: Number(amount),
          categoryId: this.data.selectedCategory,
          categoryName: this.data.selectedCategoryName,
          categoryIcon: this.data.selectedCategoryIcon,
          account: this.data.payment,
          payment: paymentLabel,
          payer: payerName,
          date: formatDate(new Date()),
          note: this.data.note,
        },
      })

      const res = result.result as any
      if (res.code === 0) {
        wx.showToast({ title: '保存成功', icon: 'success' })
        this.resetForm()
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

  resetForm() {
    this.setData({
      amount: 0,
      amountStr: '',
      recordType: 'expense',
      selectedCategory: '',
      selectedCategoryName: '',
      selectedCategoryIcon: '',
      categoryIndex: -1,
      payment: 'wechat',
      payerIndex: 0,
      note: '',
      autoFocus: true,
      submitting: false,
    })
  },
})
