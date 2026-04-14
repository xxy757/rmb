const { DEFAULT_EXPENSE_CATEGORIES, DEFAULT_INCOME_CATEGORIES } = require('./constants/category')

App({
  globalData: {
    userInfo: null as any,
    settings: {
      theme: 'light' as 'light' | 'dark',
      currency: 'CNY',
      offlineMode: false,
    },
    store: {} as Record<string, any>,
    categories: [] as any[],
    categoriesLoaded: false,
  },

  onLaunch() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
      return
    }
    wx.cloud.init({
      traceUser: true,
    })
    this.loadUserInfo()
    this.loadUserSettings()
    this.loadCategories()
  },

  loadUserInfo() {
    try {
      const info = wx.getStorageSync('userInfo')
      if (info) {
        this.globalData.userInfo = info
      }
    } catch (e) {
      console.error('加载用户信息失败', e)
    }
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

  loadCategories() {
    const allCategories = [
      ...DEFAULT_EXPENSE_CATEGORIES.map((c: any) => ({ ...c, _id: c.id })),
      ...DEFAULT_INCOME_CATEGORIES.map((c: any) => ({ ...c, _id: c.id })),
    ]
    this.globalData.categories = allCategories
    this.globalData.categoriesLoaded = true

    this.refreshCategoriesFromCloud()
  },

  async refreshCategoriesFromCloud() {
    try {
      const db = wx.cloud.database()
      const _ = db.command
      const openid = this.globalData.userInfo?.openid || await this.getOpenId()
      const { data } = await db.collection('categories')
        .where({ userId: _.in(['system', openid || '__anonymous__']) })
        .orderBy('sortOrder', 'asc')
        .get()
      if (data && data.length > 0) {
        this.globalData.categories = data
        try {
          wx.setStorageSync('categories', data)
        } catch (e) {
          console.error('缓存分类失败', e)
        }
      }
    } catch (e) {
      console.error('从云端刷新分类失败，使用本地默认分类', e)
    }
  },

  async getOpenId(): Promise<string> {
    try {
      const res = await wx.cloud.callFunction({ name: 'getOpenId' })
      const openid = (res.result as any)?.openid || (res.result as any)?.data?.openid || ''
      if (openid && this.globalData.userInfo) {
        this.globalData.userInfo.openid = openid
      }
      return openid
    } catch (e) {
      console.error('获取 openid 失败', e)
      return ''
    }
  },

  getCategories(): any[] {
    return this.globalData.categories || []
  },

  clearCategoryCache() {
    this.globalData.categories = []
    this.globalData.categoriesLoaded = false
    try {
      wx.removeStorageSync('categories')
    } catch (e) {
      console.error('清除分类缓存失败', e)
    }
  },
})
