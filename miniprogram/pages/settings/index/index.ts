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
      content: '将清除本地缓存数据（不影响登录信息和账本设置）',
    })
    if (!res.confirm) return
    try {
      const protectedKeys = ['userInfo', 'bookMode', 'budget_settings', 'budget_alert_enabled', 'rmb_current_user', 'app_settings', 'categories']
      const protectedValues: Record<string, any> = {}
      protectedKeys.forEach(key => {
        try {
          const val = wx.getStorageSync(key)
          if (val) protectedValues[key] = val
        } catch (e) {}
      })
      wx.clearStorageSync()
      for (const [key, value] of Object.entries(protectedValues)) {
        wx.setStorageSync(key, value)
      }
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