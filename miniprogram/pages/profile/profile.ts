import { getDefaultShareMessage } from '../../utils/share'

const app = getApp<IAppOption>()

Page({
  data: {
    userInfo: null as any,
    currentMode: 'single',
    members: [] as { name: string; role: string }[],
    shareBooks: [] as any[],
  },

  onShow() {
    let info = app.globalData.userInfo
    if (!info) {
      try {
        info = wx.getStorageSync('userInfo')
        if (info) {
          app.globalData.userInfo = info
        }
      } catch (e) {
        console.error('读取用户信息失败', e)
      }
    }
    const mode = wx.getStorageSync('bookMode') || 'single'
    this.setData({
      userInfo: info,
      currentMode: mode,
      members: this.getMembersByMode(mode),
    })
    if (mode !== 'single') {
      this.loadShareBooks()
    }
  },

  async loadShareBooks() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'share_getStatistics',
        data: { action: 'listBooks' },
      })
      const res = result.result as any
      if (res.code === 0 && res.data && res.data.length > 0) {
        this.setData({ shareBooks: res.data })
        const firstBook = res.data[0]
        if (firstBook && firstBook.members) {
          const members = firstBook.members.map((m: any) => ({
            name: m.nickname || m.userId || '未知成员',
            role: m.role === 'admin' ? '管理员' : '成员',
          }))
          this.setData({ members })
        }
      }
    } catch (e) {
      console.error('加载共享账本失败', e)
    }
  },

  getMembersByMode(mode: string): { name: string; role: string }[] {
    if (mode !== 'single') {
      return []
    }
    const nickname = app.globalData.userInfo?.nickname || app.globalData.userInfo?.nickName || '我'
    return [
      { name: nickname, role: '个人模式' },
    ]
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },

  goTo(e: any) {
    wx.navigateTo({ url: e.currentTarget.dataset.url })
  },

  async switchMode(e: any) {
    const mode = e.currentTarget.dataset.mode
    this.setData({ currentMode: mode })
    wx.setStorageSync('bookMode', mode)

    if (mode !== 'single') {
      await this.loadShareBooks()
    } else {
      this.setData({ members: this.getMembersByMode(mode) })
    }

    wx.showToast({
      title: mode === 'family' ? '已切换家庭模式' : mode === 'couple' ? '已切换情侣模式' : '已切换普通模式',
      icon: 'success',
    })
  },

  onLogout() {
    wx.showModal({
      title: '确认退出',
      content: '退出后需要重新登录',
      success: (res) => {
        if (res.confirm) {
          app.globalData.userInfo = null
          wx.removeStorageSync('userInfo')
          this.setData({ userInfo: null })
          wx.redirectTo({ url: '/pages/login/login' })
        }
      },
    })
  },

  onShareAppMessage() {
    return getDefaultShareMessage()
  },
})
