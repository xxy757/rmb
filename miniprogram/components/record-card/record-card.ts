Component({
  properties: {
    recordId: { type: String, value: '' },
    icon: { type: String, value: '' },
    categoryName: { type: String, value: '' },
    note: { type: String, value: '' },
    amount: { type: String, value: '0.00' },
    type: { type: String, value: 'expense' },
    date: { type: String, value: '' },
  },

  methods: {
    onTap() {
      this.triggerEvent('tap', { id: this.properties.recordId })
    },
  },
})
