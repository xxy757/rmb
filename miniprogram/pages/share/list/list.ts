const app = getApp<IAppOption>()
import { formatDate } from '../../../utils/date'
import { getShareCoverImage } from '../../../utils/share'

Page({
  data: {
    books: [] as any[],
    loading: false,
    showCreateModal: false,
    showJoinModal: false,
    newBookName: '',
    inviteCode: '',
    creating: false,
    joining: false,
    sharedBookId: '',
    sharedBookName: '',
    sharedInviteCode: '',
  },

  onLoad(options: any) {
    if (options && options.inviteCode) {
      this.setData({
        showJoinModal: true,
        inviteCode: options.inviteCode.toUpperCase(),
      })
    }
    this.loadBooks()
  },

  onShow() {
    this.loadBooks()
  },

  onPullDownRefresh() {
    this.loadBooks().then(() => wx.stopPullDownRefresh())
  },

  async loadBooks() {
    this.setData({ loading: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'share_getStatistics',
        data: { action: 'listBooks' },
      })
      const res = result.result as any
      if (res.code === 0) {
        this.setData({ books: res.data || [] })
      }
    } catch (e) {
      console.error('加载账本列表失败', e)
    } finally {
      this.setData({ loading: false })
    }
  },

  showCreate() {
    this.setData({ showCreateModal: true, newBookName: '' })
  },

  hideCreate() {
    this.setData({ showCreateModal: false })
  },

  onBookNameInput(e: any) {
    this.setData({ newBookName: e.detail.value })
  },

  async onCreateBook() {
    const name = this.data.newBookName.trim()
    if (!name) {
      wx.showToast({ title: '请输入账本名称', icon: 'none' })
      return
    }

    this.setData({ creating: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'share_createBook',
        data: { name },
      })
      const res = result.result as any
      if (res.code === 0) {
        wx.showToast({ title: '创建成功', icon: 'success' })
        this.setData({ showCreateModal: false })
        this.loadBooks()
      } else {
        wx.showToast({ title: res.message || '创建失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '创建失败', icon: 'none' })
    } finally {
      this.setData({ creating: false })
    }
  },

  showJoin() {
    this.setData({ showJoinModal: true, inviteCode: '' })
  },

  hideJoin() {
    this.setData({ showJoinModal: false })
  },

  onInviteCodeInput(e: any) {
    this.setData({ inviteCode: e.detail.value.toUpperCase() })
  },

  async onJoinBook() {
    const code = this.data.inviteCode.trim()
    if (!code) {
      wx.showToast({ title: '请输入邀请码', icon: 'none' })
      return
    }

    this.setData({ joining: true })
    try {
      const result = await wx.cloud.callFunction({
        name: 'share_joinBook',
        data: { inviteCode: code },
      })
      const res = result.result as any
      if (res.code === 0) {
        wx.showToast({ title: '加入成功', icon: 'success' })
        this.setData({ showJoinModal: false })
        this.loadBooks()
      } else {
        wx.showToast({ title: res.message || '加入失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '加入失败', icon: 'none' })
    } finally {
      this.setData({ joining: false })
    }
  },

  goToDetail(e: any) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/share/detail/detail?bookId=${id}` })
  },

  goToMembers(e: any) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/share/members/members?bookId=${id}` })
  },

  onShareBook(e: any) {
    const dataset = e.currentTarget.dataset || {}
    this.setData({
      sharedBookId: dataset.id || '',
      sharedBookName: dataset.name || '',
      sharedInviteCode: dataset.code || '',
    })
  },

  onShareAppMessage() {
    const code = this.data.sharedInviteCode
    const name = this.data.sharedBookName
    const imageUrl = getShareCoverImage()
    if (code) {
      return {
        title: `邀请你加入「${name}」一起记账`,
        path: `/pages/share/list/list?inviteCode=${code}`,
        imageUrl,
      }
    }
    const books = this.data.books
    if (books.length > 0) {
      return {
        title: '邀请你一起记账',
        path: '/pages/share/list/list',
        imageUrl,
      }
    }
    return {
      title: '家庭记账本',
      path: '/pages/index/index',
      imageUrl,
    }
  },
})
