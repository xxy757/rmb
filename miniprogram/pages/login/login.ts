const app = getApp<IAppOption>()

Page({
  data: {
    loading: false,
    showProfileForm: false,
    nickname: '',
    avatarUrl: '',
    tempUserData: null as any,
  },

  async onLogin() {
    this.setData({ loading: true })

    try {
      const loginRes = await wx.login()
      const result = await wx.cloud.callFunction({
        name: 'user_login',
        data: {
          code: loginRes.code,
        },
      })

      const res = result.result as any
      if (res.code === 0) {
        const userData = res.data

        // 如果是新用户或者没有昵称/头像，显示填写表单
        if (userData.isNew || !userData.nickname || userData.nickname === '微信用户' || !userData.avatar) {
          this.setData({
            showProfileForm: true,
            tempUserData: userData,
            nickname: userData.nickname || '',
            avatarUrl: userData.avatar || '',
            loading: false,
          })
        } else {
          // 已有完整信息，直接登录
          app.globalData.userInfo = userData
          wx.setStorageSync('userInfo', userData)
          wx.switchTab({ url: '/pages/record/add/add' })
        }
      } else {
        wx.showToast({ title: res.message || '登录失败', icon: 'none' })
        this.setData({ loading: false })
      }
    } catch (err) {
      console.error('登录失败', err)
      wx.showToast({ title: '登录失败，请重试', icon: 'none' })
      this.setData({ loading: false })
    }
  },

  // 选择头像
  onChooseAvatar(e: any) {
    const { avatarUrl } = e.detail
    this.setData({ avatarUrl })
  },

  // 昵称输入
  onNicknameInput(e: any) {
    this.setData({ nickname: e.detail.value })
  },

  // 提交用户信息
  async onSubmitProfile() {
    const { nickname, avatarUrl, tempUserData } = this.data

    if (!nickname.trim()) {
      wx.showToast({ title: '请输入昵称', icon: 'none' })
      return
    }

    this.setData({ loading: true })

    try {
      // 上传头像到云存储
      let finalAvatarUrl = avatarUrl
      if (avatarUrl && avatarUrl.startsWith('wxfile://')) {
        const uploadRes = await wx.cloud.uploadFile({
          cloudPath: `avatars/${tempUserData._id}_${Date.now()}.jpg`,
          filePath: avatarUrl,
        })
        finalAvatarUrl = uploadRes.fileID
      }

      // 更新用户信息
      const result = await wx.cloud.callFunction({
        name: 'user_updateProfile',
        data: {
          userId: tempUserData._id,
          nickname: nickname.trim(),
          avatar: finalAvatarUrl,
        },
      })

      const res = result.result as any
      if (res.code === 0) {
        const userData = { ...tempUserData, nickname: nickname.trim(), avatar: finalAvatarUrl }
        app.globalData.userInfo = userData
        wx.setStorageSync('userInfo', userData)
        wx.switchTab({ url: '/pages/record/add/add' })
      } else {
        wx.showToast({ title: res.message || '保存失败', icon: 'none' })
        this.setData({ loading: false })
      }
    } catch (err) {
      console.error('保存用户信息失败', err)
      wx.showToast({ title: '保存失败，请重试', icon: 'none' })
      this.setData({ loading: false })
    }
  },

  // 跳过设置（使用默认信息）
  onSkip() {
    const { tempUserData } = this.data
    app.globalData.userInfo = tempUserData
    wx.setStorageSync('userInfo', tempUserData)
    wx.switchTab({ url: '/pages/record/add/add' })
  },
})
