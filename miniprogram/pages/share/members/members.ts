Page({
  data: {
    bookId: '',
    book: null as any,
    members: [] as any[],
    loading: false,
    isAdmin: false,
  },

  onLoad(options: any) {
    if (options.bookId) {
      this.setData({ bookId: options.bookId })
    }
    this.loadMembers()
  },

  async loadMembers() {
    this.setData({ loading: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'share_getStatistics',
        data: { bookId: this.data.bookId, action: 'members' },
      })
      const res = result.result as any
      if (res.code === 0) {
        this.setData({
          book: res.data.book,
          members: res.data.book ? res.data.book.members : [],
          isAdmin: res.data.isAdmin || false,
        })
      }
    } catch (e) {
      console.error('加载成员失败', e)
    } finally {
      this.setData({ loading: false })
    }
  },

  onCopyInviteCode() {
    if (this.data.book) {
      wx.setClipboardData({
        data: this.data.book.inviteCode,
        success: () => wx.showToast({ title: '已复制邀请码', icon: 'success' }),
      })
    }
  },

  async onRemoveMember(e: any) {
    const userId = e.currentTarget.dataset.userid
    const res = await wx.showModal({
      title: '确认移除',
      content: '确定要移除该成员吗？',
    })
    if (!res.confirm) return

    try {
      const result = await wx.cloud.callFunction({
        name: 'share_manageMember',
        data: { bookId: this.data.bookId, action: 'remove', targetUserId: userId },
      })
      const resp = result.result as any
      if (resp.code === 0) {
        wx.showToast({ title: '已移除', icon: 'success' })
        this.loadMembers()
      } else {
        wx.showToast({ title: resp.message || '操作失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '操作失败', icon: 'none' })
    }
  },

  async onSetRole(e: any) {
    const { userid, role } = e.currentTarget.dataset
    try {
      const result = await wx.cloud.callFunction({
        name: 'share_manageMember',
        data: { bookId: this.data.bookId, action: 'setRole', targetUserId: userid, role },
      })
      const resp = result.result as any
      if (resp.code === 0) {
        wx.showToast({ title: '设置成功', icon: 'success' })
        this.loadMembers()
      } else {
        wx.showToast({ title: resp.message || '设置失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '设置失败', icon: 'none' })
    }
  },
})
