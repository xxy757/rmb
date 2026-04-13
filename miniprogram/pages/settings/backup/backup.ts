Page({
  data: {
    lastBackupTime: '',
    backupList: [] as any[],
    loading: false,
    backing: false,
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
      const result = await wx.cloud.callFunction({
        name: 'record_list',
        data: { pageSize: 9999 },
      })
      const res = result.result as any
      if (res.code === 0) {
        const records = res.data.list || res.data
        const backupData = {
          time: new Date().toISOString(),
          records: records,
          version: '1.0.0',
        }
        const list = this.data.backupList
        list.unshift(backupData)
        wx.setStorageSync('rmb_backup_list', list)
        wx.setStorageSync('rmb_last_backup_time', backupData.time)
        this.setData({ lastBackupTime: backupData.time, backupList: list })
        wx.showToast({ title: '备份成功', icon: 'success' })
      }
    } catch (e) {
      wx.showToast({ title: '备份失败', icon: 'none' })
    } finally {
      this.setData({ backing: false })
    }
  },

  async onRestore(e: any) {
    const index = e.currentTarget.dataset.index
    const backup = this.data.backupList[index]
    if (!backup) return
    const res = await wx.showModal({
      title: '恢复数据',
      content: '将恢复到 ' + backup.time + ' 的备份，确定？',
    })
    if (!res.confirm) return
    wx.showToast({ title: '恢复功能开发中', icon: 'none' })
  },
})