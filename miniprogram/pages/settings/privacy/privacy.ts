Page({
  data: {
    enableFingerprint: false,
    enableEncryption: false,
    enableAnalytics: true,
  },

  onLoad() {
    this.setData({
      enableFingerprint: wx.getStorageSync('rmb_privacy_fingerprint') || false,
      enableEncryption: wx.getStorageSync('rmb_privacy_encryption') || false,
      enableAnalytics: wx.getStorageSync('rmb_privacy_analytics') !== false,
    })
  },

  toggleFingerprint() {
    const val = !this.data.enableFingerprint
    this.setData({ enableFingerprint: val })
    wx.setStorageSync('rmb_privacy_fingerprint', val)
    if (val) {
      wx.showToast({ title: '指纹锁已开启', icon: 'success' })
    }
  },

  toggleEncryption() {
    const val = !this.data.enableEncryption
    this.setData({ enableEncryption: val })
    wx.setStorageSync('rmb_privacy_encryption', val)
    if (val) {
      wx.showToast({ title: '数据加密已开启', icon: 'success' })
    }
  },

  toggleAnalytics() {
    const val = !this.data.enableAnalytics
    this.setData({ enableAnalytics: val })
    wx.setStorageSync('rmb_privacy_analytics', val)
  },
})