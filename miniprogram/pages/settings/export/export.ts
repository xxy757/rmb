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
    let startYear = now.getFullYear()
    let startMonth = m > 3 ? m - 3 : m + 9
    if (m <= 3) startYear -= 1
    const start = startYear + '-' + String(startMonth).padStart(2, '0') + '-01'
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
      // 分批获取所有记录
      const allRecords = await this.fetchAllRecords()

      if (!allRecords || allRecords.length === 0) {
        wx.showToast({ title: '没有数据可导出', icon: 'none' })
        return
      }

      let content = ''
      const format = this.data.exportFormat

      if (format === 'csv') {
        content = this.generateCSV(allRecords)
      } else if (format === 'excel') {
        content = this.generateExcel(allRecords)
      } else {
        content = JSON.stringify(allRecords, null, 2)
      }

      const fs = wx.getFileSystemManager()
      const ext = format === 'excel' ? 'xls' : format
      const filePath = wx.env.USER_DATA_PATH + '/export_' + Date.now() + '.' + ext
      fs.writeFileSync(filePath, content, 'utf8')
      wx.shareFileMessage({
        filePath,
        success: () => wx.showToast({ title: '导出成功', icon: 'success' }),
        fail: () => wx.showToast({ title: '分享失败', icon: 'none' }),
      })
    } catch (e) {
      console.error('导出失败', e)
      wx.showToast({ title: '导出失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  async fetchAllRecords(): Promise<any[]> {
    const allRecords: any[] = []
    let page = 1
    const pageSize = 100
    let hasMore = true

    while (hasMore) {
      const result = await wx.cloud.callFunction({
        name: 'record_list',
        data: {
          startDate: this.data.startDate,
          endDate: this.data.endDate,
          page,
          pageSize,
        },
      })
      const res = result.result as any
      if (res.code === 0 && res.data) {
        const records = res.data.list || res.data
        allRecords.push(...records)
        hasMore = records.length === pageSize
        page++
      } else {
        hasMore = false
      }
    }

    return allRecords
  },

  generateCSV(records: any[]): string {
    const escape = (v: string) => {
      // 防止 CSV 注入：以 = + - @ 开头的值添加单引号前缀
      let safe = String(v).replace(/\r\n?/g, ' ')
      if (/^[=+\-@\t]/.test(safe)) {
        safe = "'" + safe
      }
      if (safe.includes(',') || safe.includes('"') || safe.includes('\n')) {
        return '"' + safe.replace(/"/g, '""') + '"'
      }
      return safe
    }
    const header = '日期,类型,分类,金额,备注\n'
    const rows = records.map((r: any) =>
      escape(r.date || '') + ',' + escape(r.type || '') + ',' + escape(r.categoryName || '') + ',' + (r.amount || 0) + ',' + escape(r.note || '')
    ).join('\n')
    return header + rows
  },

  generateExcel(records: any[]): string {
    const escapeXml = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

    const header = '<?xml version="1.0" encoding="UTF-8"?>' +
      '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
      '<Worksheet ss:Name="Sheet1"><Table>'

    const headerRow = '<Row>' +
      '<Cell><Data ss:Type="String">日期</Data></Cell>' +
      '<Cell><Data ss:Type="String">类型</Data></Cell>' +
      '<Cell><Data ss:Type="String">分类</Data></Cell>' +
      '<Cell><Data ss:Type="String">金额</Data></Cell>' +
      '<Cell><Data ss:Type="String">备注</Data></Cell>' +
      '</Row>'

    const dataRows = records.map((r: any) =>
      '<Row>' +
      `<Cell><Data ss:Type="String">${escapeXml(r.date || '')}</Data></Cell>` +
      `<Cell><Data ss:Type="String">${escapeXml(r.type || '')}</Data></Cell>` +
      `<Cell><Data ss:Type="String">${escapeXml(r.categoryName || '')}</Data></Cell>` +
      `<Cell><Data ss:Type="Number">${r.amount || 0}</Data></Cell>` +
      `<Cell><Data ss:Type="String">${escapeXml(r.note || '')}</Data></Cell>` +
      '</Row>'
    ).join('')

    const footer = '</Table></Worksheet></Workbook>'
    return header + headerRow + dataRows + footer
  },
})
