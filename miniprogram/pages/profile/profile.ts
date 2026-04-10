const app = getApp<IAppOption>()

Page({
  data: {
    userInfo: null as any,
  },

  onShow() {
    this.setData({
      userInfo: app.globalData.userInfo,
    })
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },

  goTo(e: any) {
    wx.navigateTo({ url: e.currentTarget.dataset.url })
  },
})
