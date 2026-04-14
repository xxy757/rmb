Page({
  data: {
    recordId: '',
    amount: '',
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
    submitting: false,
  },

  onLoad(options: any) {
    if (options.id) {
      this.setData({ recordId: options.id })
      this.loadRecord(options.id)
    }
    this.loadCategories()
  },

  async loadRecord(id: string) {
    try {
      const result = await wx.cloud.callFunction({
        name: 'record_getById',
        data: { recordId: id },
      })
      const res = result.result as any
      if (res.code === 0 && res.data) {
        const data = res.data
        const accIdx = this.data.accountOptions.findIndex(a => a.value === data.account)
        this.setData({
          amount: String(data.amount),
          recordType: data.type,
          selectedCategory: data.categoryId,
          selectedCategoryName: data.categoryName,
          selectedCategoryIcon: data.categoryIcon,
          selectedDate: data.date,
          account: data.account || 'cash',
          accountLabel: this.data.accountOptions[accIdx >= 0 ? accIdx : 2].label,
          accountIndex: accIdx >= 0 ? accIdx : 2,
          note: data.note || '',
        })
      } else {
        wx.showToast({ title: res.message || '记录不存在', icon: 'none' })
      }
    } catch (e) {
      console.error('加载记录失败', e)
      wx.showToast({ title: '记录不存在', icon: 'none' })
    }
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

  onAmountInput(e: any) {
    this.setData({ amount: e.detail.value })
  },

  switchType(e: any) {
    this.setData({ recordType: e.currentTarget.dataset.type })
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

  onDateChange(e: any) {
    this.setData({ selectedDate: e.detail.value })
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

    const amount = parseFloat(this.data.amount)
    if (!amount || amount <= 0) {
      wx.showToast({ title: '请输入有效金额', icon: 'none' })
      return
    }
    if (!this.data.selectedCategory) {
      wx.showToast({ title: '请选择分类', icon: 'none' })
      return
    }

    this.setData({ submitting: true })

    try {
      const result = await wx.cloud.callFunction({
        name: 'record_update',
        data: {
          recordId: this.data.recordId,
          type: this.data.recordType,
          amount,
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
        wx.showToast({ title: '修改成功', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 1500)
      } else {
        wx.showToast({ title: res.message || '修改失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '修改失败', icon: 'none' })
    } finally {
      this.setData({ submitting: false })
    }
  },
})
