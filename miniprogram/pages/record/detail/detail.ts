import { formatAmount } from '../../../utils/number'

const ACCOUNT_LABELS: Record<string, string> = {
  wechat: '微信',
  alipay: '支付宝',
  cash: '现金',
  bank_card: '银行卡',
  other: '其他',
}

Page({
  data: {
    recordId: '',
    record: {} as any,
    showDeleteDialog: false,
  },

  onLoad(options: any) {
    if (options.id) {
      this.setData({ recordId: options.id })
      this.loadRecord(options.id)
    }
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
        const record = {
          ...data,
          amountFormatted: formatAmount(data.amount),
          accountLabel: ACCOUNT_LABELS[data.account] || data.account,
        }
        this.setData({ record })
        wx.setNavigationBarTitle({ title: record.categoryName || '记录详情' })
      } else {
        wx.showToast({ title: res.message || '记录不存在', icon: 'none' })
      }
    } catch (e) {
      console.error('加载记录失败', e)
      wx.showToast({ title: '记录不存在', icon: 'none' })
    }
  },

  goEdit() {
    wx.navigateTo({
      url: `/pages/record/edit/edit?id=${this.data.recordId}`,
    })
  },

  onDelete() {
    this.setData({ showDeleteDialog: true })
  },

  onCancelDelete() {
    this.setData({ showDeleteDialog: false })
  },

  async onConfirmDelete() {
    this.setData({ showDeleteDialog: false })
    try {
      const result = await wx.cloud.callFunction({
        name: 'record_delete',
        data: { recordId: this.data.recordId },
      })
      const res = result.result as any
      if (res.code === 0) {
        wx.showToast({ title: '已删除', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 1500)
      } else {
        wx.showToast({ title: res.message || '删除失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '删除失败', icon: 'none' })
    }
  },
})
