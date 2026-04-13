const app = getApp<IAppOption>()
import { formatDate } from '../../../utils/date'
import { formatAmount } from '../../../utils/number'

Page({
  data: {
    inputText: '',
    parsedResult: null as any,
    isRecording: false,
    loading: false,
    showResult: false,
    categories: [] as any[],
    selectedCategory: '',
    selectedCategoryName: '',
    amount: 0,
    recordType: 'expense' as 'expense' | 'income',
    note: '',
    selectedDate: '',
    submitting: false,
  },

  onLoad() {
    const today = formatDate(new Date())
    this.setData({ selectedDate: today })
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

  onInputChange(e: any) {
    this.setData({ inputText: e.detail.value })
  },

  async onParse() {
    const text = this.data.inputText.trim()
    if (!text) {
      wx.showToast({ title: '请输入内容', icon: 'none' })
      return
    }

    this.setData({ loading: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'voice_parse',
        data: { text },
      })
      const res = result.result as any
      if (res.code === 0 && res.data) {
        const parsed = res.data
        this.setData({
          parsedResult: parsed,
          showResult: true,
          amount: parsed.amount || 0,
          recordType: parsed.type || 'expense',
          note: parsed.note || text,
          selectedCategory: parsed.categoryId || '',
          selectedCategoryName: parsed.categoryName || '',
        })
      } else {
        wx.showToast({ title: '无法识别，请手动输入', icon: 'none' })
      }
    } catch (e) {
      console.error('解析失败', e)
      wx.showToast({ title: '解析失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  onStartRecord() {
    const plugin = requirePlugin('WechatSI')
    const manager = plugin.getRecordRecognitionManager()

    manager.onStart(() => {
      this.setData({ isRecording: true })
    })

    manager.onStop((res: any) => {
      this.setData({ isRecording: false })
      if (res.result) {
        this.setData({ inputText: res.result })
        this.onParse()
      }
    })

    manager.onError((err: any) => {
      this.setData({ isRecording: false })
      console.error('语音识别错误', err)
      wx.showToast({ title: '语音识别失败', icon: 'none' })
    })

    manager.start({ lang: 'zh_CN' })
  },

  onStopRecord() {
    const plugin = requirePlugin('WechatSI')
    const manager = plugin.getRecordRecognitionManager()
    manager.stop()
  },

  switchType(e: any) {
    this.setData({ recordType: e.currentTarget.dataset.type })
  },

  onAmountChange(e: any) {
    this.setData({ amount: e.detail.value })
  },

  onDateChange(e: any) {
    this.setData({ selectedDate: e.detail.value })
  },

  onNoteInput(e: any) {
    this.setData({ note: e.detail.value })
  },

  onCategorySelect(e: any) {
    this.setData({
      selectedCategory: e.detail.categoryId,
      selectedCategoryName: e.detail.categoryName,
    })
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
          date: this.data.selectedDate,
          note: this.data.note,
        },
      })

      const res = result.result as any
      if (res.code === 0) {
        if (this.data.inputText) {
          await this.saveTemplate()
        }
        wx.showToast({ title: '保存成功', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 1500)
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

  async saveTemplate() {
    try {
      await wx.cloud.callFunction({
        name: 'voice_saveTemplate',
        data: {
          phrase: this.data.inputText,
          parsed: this.data.parsedResult,
        },
      })
    } catch (e) {
      console.error('保存模板失败', e)
    }
  },

  goTemplates() {
    wx.navigateTo({ url: '/pages/voice/templates/templates' })
  },

  resetForm() {
    this.setData({
      inputText: '',
      parsedResult: null,
      showResult: false,
      amount: 0,
      note: '',
      selectedCategory: '',
      selectedCategoryName: '',
    })
  },
})

function requirePlugin(name: string): any {
  return (wx as any).requirePlugin(name)
}
