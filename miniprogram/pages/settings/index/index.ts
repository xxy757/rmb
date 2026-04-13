Page({
  data: {
    userInfo: null as any,
    version: '1.0.0',
  },

  onLoad() {
    const app = getApp<IAppOption>()
    if (app.globalData.userInfo) {
      this.setData({ userInfo: app.globalData.userInfo })
    }
  },

  goToExport() {
    wx.navigateTo({ url: '/pages/settings/export/export' })
  },

  goToBackup() {
    wx.navigateTo({ url: '/pages/settings/backup/backup' })
  },

  goToPrivacy() {
    wx.navigateTo({ url: '/pages/settings/privacy/privacy' })
  },

  async onClearCache() {
    const res = await wx.showModal({
      title: '清除缓存',
      content: '确定要清除所有本地缓存吗？',
    })
    if (!res.confirm) return
    try {
      wx.clearStorageSync()
      wx.showToast({ title: '已清除', icon: 'success' })
    } catch (e) {
      wx.showToast({ title: '清除失败', icon: 'none' })
    }
  },

  onAbout() {
    wx.showModal({
      title: '关于',
      content: 'RMB记账本 v' + this.data.version + '\n一款简洁的微信小程序记账工具',
      showCancel: false,
    })
  },
})