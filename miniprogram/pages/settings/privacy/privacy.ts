Page({
  data: {
    enableAnalytics: true,
  },

  onLoad() {
    try {
      wx.removeStorageSync('rmb_privacy_fingerprint')
      wx.removeStorageSync('rmb_privacy_encryption')
    } catch (e) {
      // ignore
    }

    this.setData({
      enableAnalytics: wx.getStorageSync('rmb_privacy_analytics') !== false,
    })
  },

  toggleAnalytics() {
    const val = !this.data.enableAnalytics
    this.setData({ enableAnalytics: val })
    wx.setStorageSync('rmb_privacy_analytics', val)
  },
})
