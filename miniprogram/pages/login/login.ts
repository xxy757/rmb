const app = getApp<IAppOption>()

Page({
  data: {
    loading: false,
  },

  async onGetUserInfo(e: any) {
    if (e.detail.errMsg !== 'getUserInfo:ok') {
      wx.showToast({ title: '需要授权才能使用', icon: 'none' })
      return
    }

    this.setData({ loading: true })

    try {
      const result = await wx.cloud.callFunction({
        name: 'user_login',
        data: {
          code: (await wx.login()).code,
          userInfo: e.detail.userInfo,
        },
      })

      const res = result.result as any
      if (res.code === 0) {
        app.globalData.userInfo = res.data
        wx.switchTab({ url: '/pages/index/index' })
      } else {
        wx.showToast({ title: res.message || '登录失败', icon: 'none' })
      }
    } catch (err) {
      console.error('登录失败', err)
      wx.showToast({ title: '登录失败，请重试', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },
})
