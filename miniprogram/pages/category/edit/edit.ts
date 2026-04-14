Page({
  data: {
    categoryId: '',
    name: '',
    selectedIcon: '📋',
    catType: 'expense' as 'expense' | 'income',
    showIcons: false,
    showDeleteDialog: false,
    saving: false,
    iconOptions: [
      '🍜', '🚗', '🛍️', '🎮', '🏠', '💊', '📚', '📱', '👕', '🐾',
      '👥', '📦', '💰', '🎁', '💳', '✈️', '🏋️', '🎬', '☕', '🍔',
      '🚌', '🏠', '💼', '📊', '🎯', '❤️', '⭐', '🔑', '🎪', '🎨',
    ],
  },

  onLoad(options: any) {
    if (options.id) {
      this.setData({ categoryId: options.id })
      this.loadCategory(options.id)
    }
    if (options.type) {
      this.setData({ catType: options.type as 'expense' | 'income' })
    }
  },

  async loadCategory(id: string) {
    try {
      const result = await wx.cloud.callFunction({
        name: 'category_getById',
        data: { categoryId: id },
      })
      const res = result.result as any
      if (res.code === 0 && res.data) {
        const data = res.data
        this.setData({
          name: data.name,
          selectedIcon: data.icon,
          catType: data.type,
        })
        wx.setNavigationBarTitle({ title: '编辑分类' })
      } else {
        wx.showToast({ title: res.message || '分类不存在', icon: 'none' })
      }
    } catch (e) {
      console.error('加载分类失败', e)
    }
  },

  onNameInput(e: any) {
    this.setData({ name: e.detail.value })
  },

  showIconPicker() {
    this.setData({ showIcons: !this.data.showIcons })
  },

  onIconSelect(e: any) {
    this.setData({
      selectedIcon: e.currentTarget.dataset.icon,
      showIcons: false,
    })
  },

  async onSave() {
    if (this.data.saving) return
    if (!this.data.name.trim()) {
      wx.showToast({ title: '请输入分类名称', icon: 'none' })
      return
    }

    this.setData({ saving: true })

    try {
      const action = this.data.categoryId ? 'update' : 'add'
      const data: Record<string, any> = {
        action,
        categoryData: {
          name: this.data.name.trim(),
          icon: this.data.selectedIcon,
          type: this.data.catType,
          scope: 'personal',
        },
      }

      if (this.data.categoryId) {
        data.categoryId = this.data.categoryId
      }

      const result = await wx.cloud.callFunction({
        name: 'category_manage',
        data,
      })

      const res = result.result as any
      if (res.code === 0) {
        const app = getApp<IAppOption>()
        app.clearCategoryCache()
        wx.showToast({ title: '保存成功', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 1500)
      } else {
        wx.showToast({ title: res.message || '保存失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },

  onDelete() {
    this.setData({ showDeleteDialog: true })
  },

  onCancelDelete() {
    this.setData({ showDeleteDialog: false })
  },

  async onConfirmDelete() {
    this.setData({ showDeleteDialog: false })
    try {
      const result = await wx.cloud.callFunction({
        name: 'category_manage',
        data: { action: 'delete', categoryId: this.data.categoryId },
      })
      const res = result.result as any
      if (res.code === 0) {
        const app = getApp<IAppOption>()
        app.clearCategoryCache()
        wx.showToast({ title: '已删除', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 1500)
      } else {
        wx.showToast({ title: res.message || '删除失败', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: '删除失败', icon: 'none' })
    }
  },
})
