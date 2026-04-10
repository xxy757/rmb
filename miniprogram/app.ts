App({
  globalData: {
    userInfo: null as any,
    settings: {
      theme: 'light' as 'light' | 'dark',
      currency: 'CNY',
      offlineMode: false,
    },
    store: {} as Record<string, any>,
  },

  onLaunch() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
      return
    }
    wx.cloud.init({
      traceUser: true,
    })
    this.loadUserSettings()
  },

  loadUserSettings() {
    try {
      const settings = wx.getStorageSync('app_settings')
      if (settings) {
        this.globalData.settings = { ...this.globalData.settings, ...settings }
      }
    } catch (e) {
      console.error('加载设置失败', e)
    }
  },

  saveUserSettings() {
    try {
      wx.setStorageSync('app_settings', this.globalData.settings)
    } catch (e) {
      console.error('保存设置失败', e)
    }
  },

  setStoreValue(key: string, value: any) {
    this.globalData.store[key] = value
  },

  getStoreValue(key: string): any {
    return this.globalData.store[key]
  },
})
