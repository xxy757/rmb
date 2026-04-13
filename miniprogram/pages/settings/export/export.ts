Page({
  data: {
    startDate: '',
    endDate: '',
    exportFormat: 'csv',
    loading: false,
  },

  onLoad() {
    const now = new Date()
    const m = now.getMonth() + 1
    const start = now.getFullYear() + '-' + String(m > 3 ? m - 3 : m + 9).padStart(2, '0') + '-01'
    const end = now.getFullYear() + '-' + String(m).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0')
    this.setData({ startDate: start, endDate: end })
  },

  onStartDateChange(e: any) {
    this.setData({ startDate: e.detail.value })
  },

  onEndDateChange(e: any) {
    this.setData({ endDate: e.detail.value })
  },

  onFormatChange(e: any) {
    this.setData({ exportFormat: e.detail.value })
  },

  async onExport() {
    this.setData({ loading: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'record_list',
        data: {
          startDate: this.data.startDate,
          endDate: this.data.endDate,
          pageSize: 9999,
        },
      })
      const res = result.result as any
      if (res.code === 0 && res.data) {
        const records = res.data.list || res.data
        if (!records || records.length === 0) {
          wx.showToast({ title: '没有数据可导出', icon: 'none' })
          return
        }
        let content = ''
        if (this.data.exportFormat === 'csv') {
          content = this.generateCSV(records)
        } else {
          content = JSON.stringify(records, null, 2)
        }
        const fs = wx.getFileSystemManager()
        const filePath = wx.env.USER_DATA_PATH + '/export_' + Date.now() + '.' + this.data.exportFormat
        fs.writeFileSync(filePath, content, 'utf8')
        wx.shareFileMessage({
          filePath,
          success: () => wx.showToast({ title: '导出成功', icon: 'success' }),
          fail: () => wx.showToast({ title: '分享失败', icon: 'none' }),
        })
      }
    } catch (e) {
      wx.showToast({ title: '导出失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  generateCSV(records: any[]): string {
    const header = '日期,类型,分类,金额,备注\n'
    const rows = records.map((r: any) =>
      r.date + ',' + r.type + ',' + (r.categoryName || '') + ',' + r.amount + ',' + (r.note || '')
    ).join('\n')
    return header + rows
  },
})