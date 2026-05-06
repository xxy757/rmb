Page({
  data: {
    lastBackupTime: '',
    backupList: [] as any[],
    loading: false,
    backing: false,
    restoring: false,
  },

  onLoad() {
    this.loadBackupInfo()
  },

  loadBackupInfo() {
    const lastTime = wx.getStorageSync('rmb_last_backup_time')
    this.setData({ lastBackupTime: lastTime || '从未备份' })
    const list = wx.getStorageSync('rmb_backup_list') || []
    this.setData({ backupList: list })
  },

  async onBackup() {
    this.setData({ backing: true })
    try {
      // 分批获取所有记录
      const allRecords = await this.fetchAllRecords()

      const backupData = {
        time: new Date().toISOString(),
        records: allRecords,
        version: '1.0.0',
      }
      const list = this.data.backupList
      list.unshift(backupData)
      // 只保留最近10个备份
      if (list.length > 10) list.pop()
      wx.setStorageSync('rmb_backup_list', list)
      wx.setStorageSync('rmb_last_backup_time', backupData.time)
      this.setData({ lastBackupTime: backupData.time, backupList: list })
      wx.showToast({ title: '备份成功', icon: 'success' })
    } catch (e) {
      wx.showToast({ title: '备份失败', icon: 'none' })
    } finally {
      this.setData({ backing: false })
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
        data: { page, pageSize },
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

  async onRestore(e: any) {
    const index = e.currentTarget.dataset.index
    const backup = this.data.backupList[index]
    if (!backup || !backup.records) return

    const res = await wx.showModal({
      title: '恢复数据',
      content: '将恢复到 ' + backup.time + ' 的备份，当前数据将被覆盖，确定？',
    })
    if (!res.confirm) return

    this.setData({ restoring: true })
    try {
      // 先清空当前记录
      await this.clearAllRecords()

      // 批量恢复备份记录
      const records = backup.records
      const batchSize = 10
      for (let i = 0; i < records.length; i += batchSize) {
        const batch = records.slice(i, i + batchSize)
        await Promise.all(batch.map((r: any) => this.restoreRecord(r)))
      }

      wx.showToast({ title: '恢复成功', icon: 'success' })
    } catch (e) {
      console.error('恢复失败', e)
      wx.showToast({ title: '恢复失败', icon: 'none' })
    } finally {
      this.setData({ restoring: false })
    }
  },

  async clearAllRecords(): Promise<void> {
    const result = await wx.cloud.callFunction({
      name: 'record_clearAll',
      data: {},
    })
    const res = result.result as any
    if (!res || res.code !== 0) {
      throw new Error('清空记录失败')
    }
  },

  async restoreRecord(record: any): Promise<void> {
    try {
      const { _id, ...data } = record
      await wx.cloud.callFunction({
        name: 'record_add',
        data: {
          type: data.type,
          amount: data.amount,
          categoryId: data.categoryId,
          categoryName: data.categoryName,
          categoryIcon: data.categoryIcon,
          account: data.account,
          date: data.date,
          note: data.note,
          tags: data.tags,
        },
      })
    } catch (e) {
      console.error('恢复单条记录失败', e)
    }
  },
})
