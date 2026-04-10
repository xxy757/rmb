Component({
  properties: {
    value: {
      type: Number,
      value: 0,
    },
    showKeyboard: {
      type: Boolean,
      value: false,
    },
  },

  data: {
    inputStr: '',
    hasDot: false,
    decimalPlaces: 0,
  },

  observers: {
    value(val: number) {
      if (val > 0) {
        this.setData({ inputStr: val.toFixed(2) })
      }
    },
  },

  methods: {
    toggleKeyboard() {
      this.setData({ showKeyboard: !this.data.showKeyboard })
    },

    onKey(e: any) {
      const key = e.currentTarget.dataset.key
      let str = this.data.inputStr

      if (key === '.') {
        if (this.data.hasDot) return
        if (str === '') str = '0'
        this.setData({ inputStr: str + '.', hasDot: true })
        return
      }

      if (this.data.hasDot) {
        if (this.data.decimalPlaces >= 2) return
        this.setData({
          inputStr: str + key,
          decimalPlaces: this.data.decimalPlaces + 1,
        })
      } else {
        if (str === '0' && key !== '.') {
          str = ''
        }
        this.setData({ inputStr: str + key })
      }

      this.emitValue()
    },

    onDelete() {
      let str = this.data.inputStr
      if (!str) return

      const lastChar = str[str.length - 1]
      str = str.slice(0, -1)

      if (lastChar === '.') {
        this.setData({ hasDot: false, decimalPlaces: 0 })
      } else if (this.data.hasDot) {
        this.setData({ decimalPlaces: Math.max(0, this.data.decimalPlaces - 1) })
      }

      this.setData({ inputStr: str })
      this.emitValue()
    },

    onConfirm() {
      this.setData({ showKeyboard: false })
      this.emitValue()
      this.triggerEvent('confirm', { value: parseFloat(this.data.inputStr) || 0 })
    },

    onToday() {
      this.triggerEvent('settoday')
    },

    emitValue() {
      const val = parseFloat(this.data.inputStr) || 0
      this.triggerEvent('change', { value: val })
    },
  },
})
