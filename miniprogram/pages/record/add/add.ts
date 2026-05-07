const app = getApp<IAppOption>()
import { formatDate } from '../../../utils/date'
import { formatAmount } from '../../../utils/number'
import { resolveCategoryIcon } from '../../../constants/category'

// 快捷分类（前5个常用 + 更多用 actionSheet）
const QUICK_EXPENSE = ['food', 'transport', 'shopping', 'entertainment', 'housing']
const QUICK_INCOME = ['salary', 'bonus', 'investment', 'parttime', 'gift']

Page({
  data: {
    // 计算器状态
    amountStr: '',
    amountDisplay: '0',
    recordType: 'expense' as 'expense' | 'income',

    // 分类
    categories: [] as any[],
    quickCategories: [] as any[],
    selectedCategory: '',
    selectedCategoryName: '',
    selectedCategoryIcon: '',

    // 更多选项
    showMore: false,
    payment: 'wechat',
    payerOptions: ['我'] as string[],
    payerIndex: 0,
    note: '',
    date: formatDate(new Date()),

    // 底部弹窗
    showBottomSheet: false,
    currentMonth: '',
    totalExpense: '0.00',
    avgPerPerson: '0',
    balanceText: '暂无数据',
    pendingRecords: [] as any[],
    recentRecords: [] as any[],

    // 徽章
    familyBadgeText: '个人账本',
    badgeIcon: '🙋',
    _memberCount: 1,

    // 状态
    loading: false,
    submitting: false,
  },

  onLoad() {
    this.setCurrentMonth()
    this.loadCategories()
    this.updatePayerOptions()
    this.updateBadge()
  },

  onShow() {
    this.updatePayerOptions()
    this.updateBadge()
    this.loadOverview()
    this.loadRecentRecords()
  },

  // ====== 徽章 ======

  async updateBadge() {
    const mode = wx.getStorageSync('bookMode') || 'single'
    let badgeText = '个人账本'
    let badgeIcon = '🙋'
    let memberCount = 1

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
            memberCount = firstBook.members.length
            badgeText = `${memberCount}人${mode === 'family' ? '家庭' : '共享'}`
            badgeIcon = mode === 'family' ? '👨‍👩‍👧' : '💑'
          }
        }
      } catch (e) {
        console.error('加载共享账本信息失败', e)
        badgeText = mode === 'family' ? '家庭模式' : '情侣模式'
        badgeIcon = mode === 'family' ? '👨‍👩‍👧' : '💑'
      }
    }

    this.setData({
      familyBadgeText: badgeText,
      badgeIcon,
      _memberCount: memberCount,
    })
  },

  onBadgeTap() {
    wx.navigateTo({ url: '/pages/share/list/list' })
  },

  // ====== 消费人 ======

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

  // ====== 分类 ======

  async loadCategories() {
    const cached = app.getCategories()
    if (cached.length > 0) {
      this.setCategoriesForType(cached, this.data.recordType)
    }

    try {
      await app.refreshCategoriesFromCloud()
      const refreshed = app.getCategories()
      if (refreshed.length > 0) {
        this.setCategoriesForType(refreshed, this.data.recordType)
      }
    } catch (e) {
      console.error('加载分类失败', e)
      if (this.data.categories.length === 0) {
        wx.showToast({ title: '分类加载失败，请检查网络', icon: 'none', duration: 3000 })
      }
    }
  },

  setCategoriesForType(all: any[], type: 'expense' | 'income') {
    const filtered = all.filter((c: any) => c.type === type)
    const quickIds = type === 'expense' ? QUICK_EXPENSE : QUICK_INCOME
    const quick = quickIds
      .map(id => filtered.find((c: any) => c.id === id || c._id === id))
      .filter(Boolean)
      .map((c: any) => ({
        id: c._id || c.id,
        name: c.name || c.categoryName,
        icon: c.icon,
        iconEmoji: resolveCategoryIcon(c.icon),
      }))

    this.setData({
      categories: filtered,
      quickCategories: quick,
    })
  },

  onCategoryTap(e: any) {
    const idx = e.currentTarget.dataset.index
    const cat = this.data.quickCategories[idx]
    if (!cat) return

    if (this.data.selectedCategory === cat.id) {
      // 取消选中
      this.setData({
        selectedCategory: '',
        selectedCategoryName: '',
        selectedCategoryIcon: '',
      })
    } else {
      this.setData({
        selectedCategory: cat.id,
        selectedCategoryName: cat.name,
        selectedCategoryIcon: cat.icon,
      })
    }
  },

  showAllCategories() {
    const names = this.data.categories.map((c: any) => `${resolveCategoryIcon(c.icon)} ${c.name || c.categoryName || ''}`)
    if (names.length === 0) {
      wx.showToast({ title: '暂无分类', icon: 'none' })
      return
    }
    wx.showActionSheet({
      itemList: names,
      success: (res) => {
        const cat = this.data.categories[res.tapIndex]
        if (cat) {
          this.setData({
            selectedCategory: cat._id || cat.id,
            selectedCategoryName: cat.name || cat.categoryName,
            selectedCategoryIcon: cat.icon,
          })
        }
      },
    })
  },

  // ====== 类型切换 ======

  onTypeChange(e: any) {
    const type = e.currentTarget.dataset.type as 'expense' | 'income'
    if (type === this.data.recordType) return
    this.setData({
      recordType: type,
      selectedCategory: '',
      selectedCategoryName: '',
      selectedCategoryIcon: '',
    })
    this.setCategoriesForType(app.getCategories(), type)
  },

  // ====== 计算器键盘 ======

  onKeyTap(e: any) {
    const key = e.currentTarget.dataset.key
    let amountStr = this.data.amountStr

    if (key === 'backspace') {
      amountStr = amountStr.slice(0, -1)
    } else if (key === 'clear') {
      amountStr = ''
    } else if (key === 'toggle') {
      // 切换收支类型
      const newType = this.data.recordType === 'expense' ? 'income' : 'expense'
      this.setData({ recordType: newType })
      this.setCategoriesForType(app.getCategories(), newType)
      return
    } else if (key === 'confirm') {
      this.onSubmit()
      return
    } else if (key === '.') {
      if (amountStr.includes('.')) return // 已有小数点
      if (amountStr === '') amountStr = '0'
      amountStr += '.'
    } else if (key === '00') {
      if (amountStr === '' || amountStr === '0') return
      amountStr += '00'
    } else {
      // 数字键 0-9
      // 限制小数点后最多2位
      const dotIndex = amountStr.indexOf('.')
      if (dotIndex !== -1 && amountStr.length - dotIndex > 2) return
      // 限制总长度
      if (amountStr.replace('.', '').length >= 9) return
      if (amountStr === '0' && key !== '.') {
        amountStr = key
      } else {
        amountStr += key
      }
    }

    this.setData({
      amountStr,
      amountDisplay: this.formatDisplay(amountStr),
    })
  },

  formatDisplay(str: string): string {
    if (!str || str === '') return '0'
    const parts = str.split('.')
    const intPart = parts[0]
    const decPart = parts[1]

    // 千位分隔符
    const formatted = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    if (decPart !== undefined) {
      return formatted + '.' + decPart
    }
    // 如果原始字符串以小数点结尾，保留小数点
    if (str.endsWith('.')) {
      return formatted + '.'
    }
    return formatted
  },

  // ====== 更多选项 ======

  toggleMore() {
    this.setData({ showMore: !this.data.showMore })
  },

  onPaymentChange(e: any) {
    this.setData({ payment: e.currentTarget.dataset.value })
  },

  onPayerTap(e: any) {
    this.setData({ payerIndex: parseInt(e.currentTarget.dataset.index) })
  },

  onNoteInput(e: any) {
    this.setData({ note: e.detail.value })
  },

  onDateChange(e: any) {
    this.setData({ date: e.detail.value })
  },

  // ====== 提交 ======

  async onSubmit() {
    if (this.data.submitting) return

    const amount = parseFloat(this.data.amountStr)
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
      const PAYMENT_LABELS: Record<string, string> = {
        wechat: '微信',
        alipay: '支付宝',
        bank_card: '银行卡',
        cash: '现金',
        other: '其他',
      }
      const paymentLabel = PAYMENT_LABELS[this.data.payment] || '其他'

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
          date: this.data.date,
          note: this.data.note,
        },
      })

      const res = result.result as any
      if (res.code === 0) {
        wx.showToast({ title: '保存成功', icon: 'success' })
        if (res.budgetAlert) {
          setTimeout(() => this.showBudgetAlert(res.budgetAlert), 1500)
        }
        this.resetForm()
        // 刷新概览和最近记录
        this.loadOverview()
        this.loadRecentRecords()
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
      amountStr: '',
      amountDisplay: '0',
      recordType: 'expense',
      selectedCategory: '',
      selectedCategoryName: '',
      selectedCategoryIcon: '',
      payment: 'wechat',
      payerIndex: 0,
      note: '',
      date: formatDate(new Date()),
      submitting: false,
    })
    this.setCategoriesForType(app.getCategories(), 'expense')
  },

  showBudgetAlert(alert: any) {
    const title = alert.isOver ? '预算已超支' : '预算预警'
    const content = alert.isOver
      ? `「${alert.categoryName}」本月预算 ¥${alert.budgetAmount}\n已支出 ¥${alert.totalSpent}，超支 ¥${alert.overAmount}`
      : `「${alert.categoryName}」本月预算 ¥${alert.budgetAmount}\n已支出 ¥${alert.totalSpent}（${alert.percent}%），接近预算上限`

    wx.showModal({
      title,
      content,
      showCancel: true,
      cancelText: '知道了',
      confirmText: '查看预算',
      success: (res) => {
        if (res.confirm) {
          wx.navigateTo({ url: '/pages/budget/list/list' })
        }
      },
    })
  },

  // ====== 底部弹窗 — 概览数据 ======

  setCurrentMonth() {
    const now = new Date()
    const year = now.getFullYear()
    const month = now.getMonth() + 1
    this.setData({
      currentMonth: `${year}年${month}月`,
    })
  },

  getMemberCount(): number {
    return (this.data as any)._memberCount || 1
  },

  async loadOverview() {
    if (!app.globalData.userInfo) return
    try {
      const now = new Date()
      const startDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
      const endDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${lastDay}`

      const result = await wx.cloud.callFunction({
        name: 'record_getStats',
        data: { startDate, endDate },
      })
      const res = result.result as any
      if (res.code === 0) {
        const stats = res.data
        const income = stats.totalIncome || 0
        const expense = stats.totalExpense || 0
        const balance = income - expense
        let balanceText = '暂无数据'
        if (expense > 0 || income > 0) {
          balanceText = balance >= 0 ? '预算结余健康' : '支出超出收入'
        }
        const memberCount = this.getMemberCount()
        const avg = memberCount > 0 ? expense / memberCount : expense
        this.setData({
          totalExpense: formatAmount(expense),
          avgPerPerson: formatAmount(avg),
          balanceText,
        })
      }
    } catch (e) {
      console.error('加载概览失败', e)
    }
  },

  async loadRecentRecords() {
    if (!app.globalData.userInfo) return
    try {
      const result = await wx.cloud.callFunction({
        name: 'record_list',
        data: {
          page: 1,
          pageSize: 5,
        },
      })
      const res = result.result as any
      if (res.code === 0) {
        this.setData({
          recentRecords: (res.data.list || []).map((item: any) => ({
            ...item,
            amount: formatAmount(item.amount),
            categoryIcon: resolveCategoryIcon(item.categoryIcon),
            date: this.formatDisplayDate(item.date),
          })),
        })
      }
    } catch (e) {
      console.error('加载记录失败', e)
    }
  },

  formatDisplayDate(dateStr: string): string {
    const today = formatDate(new Date())
    const yesterday = formatDate(new Date(Date.now() - 86400000))
    if (dateStr === today) return '今天'
    if (dateStr === yesterday) return '昨天'
    const parts = dateStr.split('-')
    return `${parseInt(parts[1])}/${parseInt(parts[2])}`
  },

  toggleBottomSheet() {
    this.setData({ showBottomSheet: !this.data.showBottomSheet })
    if (this.data.showBottomSheet) {
      // 打开时刷新数据
      this.loadOverview()
      this.loadRecentRecords()
    }
  },

  async confirmPending(e: any) {
    const id = e.currentTarget.dataset.id
    const bookId = e.currentTarget.dataset.bookId

    if (!bookId) {
      wx.showToast({ title: '账本信息缺失', icon: 'none' })
      return
    }

    try {
      const result = await wx.cloud.callFunction({
        name: 'share_confirmRecord',
        data: { bookId, recordId: id, action: 'confirm' },
      })
      const res = result.result as any
      if (res.code === 0) {
        const records = this.data.pendingRecords.filter((r: any) => r._id !== id)
        this.setData({ pendingRecords: records })
        wx.showToast({ title: '已确认', icon: 'success' })
        this.loadOverview()
        this.loadRecentRecords()
      } else {
        wx.showToast({ title: res.message || '确认失败', icon: 'none' })
      }
    } catch (e) {
      console.error('确认记录失败', e)
      wx.showToast({ title: '确认失败', icon: 'none' })
    }
  },

  goToDetail(e: any) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/record/detail/detail?id=${id}` })
  },
})
