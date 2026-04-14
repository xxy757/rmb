Component({
  properties: {
    categories: {
      type: Array,
      value: [],
    },
    selectedId: {
      type: String,
      value: '',
    },
    activeType: {
      type: String,
      value: 'expense',
    },
  },

  data: {
    currentCategories: [] as any[],
  },

  observers: {
    'categories, activeType'(cats: any[], type: string) {
      const filtered = (cats || []).filter((c: any) => c.type === type)
      this.setData({ currentCategories: filtered })
    },
  },

  methods: {
    switchType(e: any) {
      const type = e.currentTarget.dataset.type
      this.setData({ activeType: type })
      this.triggerEvent('typechange', { type })
    },

    onSelect(e: any) {
      const { id, name, icon } = e.currentTarget.dataset
      const categoryId = String(id)
      this.setData({ selectedId: categoryId })
      this.triggerEvent('select', { categoryId, categoryName: name, categoryIcon: icon })
    },
  },
})
