const CHINESE_DIGITS: Record<string, number> = {
  '零': 0, '一': 1, '二': 2, '两': 2, '三': 3, '四': 4,
  '五': 5, '六': 6, '七': 7, '八': 8, '九': 9,
}

const CHINESE_UNITS: Record<string, number> = {
  '十': 10, '百': 100, '千': 1000, '万': 10000,
}

export function chineseToNumber(text: string): number {
  if (!text) return 0

  const arabicMatch = text.match(/[\d.]+/)
  if (arabicMatch) {
    return parseFloat(arabicMatch[0])
  }

  let result = 0
  let current = 0
  let section = 0
  let lastUnit = 0
  let zeroAfterUnit = false

  for (let i = 0; i < text.length; i++) {
    const char = text[i]

    if (CHINESE_DIGITS[char] !== undefined) {
      current = CHINESE_DIGITS[char]
      if (char === '零') zeroAfterUnit = true
    } else if (CHINESE_UNITS[char] !== undefined) {
      const unit = CHINESE_UNITS[char]
      if (unit === 10000) {
        section = (section + current) * unit
        current = 0
      } else {
        if (current === 0 && char === '十') {
          current = 1
        }
        section += current * unit
        current = 0
      }
      lastUnit = unit
      zeroAfterUnit = false
    }
  }

  if (current > 0 && lastUnit >= 100 && !zeroAfterUnit) {
    section += current * (lastUnit / 10)
    current = 0
  }

  result = section + current

  return result
}

export function formatAmount(amount: number, showSign: boolean = false): string {
  if (typeof amount !== 'number' || isNaN(amount)) return '0.00'

  const abs = Math.abs(amount)
  const formatted = abs.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')

  if (showSign) {
    return amount >= 0 ? `+${formatted}` : `-${formatted}`
  }
  return formatted
}

export function formatAmountChinese(amount: number): string {
  const digits = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖']
  const units = ['', '拾', '佰', '仟']
  const bigUnits = ['', '万', '亿']

  if (amount === 0) return '零元'

  const intPart = Math.floor(Math.abs(amount))
  const decPart = Math.round((Math.abs(amount) - intPart) * 100)

  let result = ''
  let zeroFlag = false

  if (intPart > 0) {
    const intStr = String(intPart)
    const len = intStr.length
    for (let i = 0; i < len; i++) {
      const digit = parseInt(intStr[i], 10)
      const pos = len - 1 - i
      const unitIdx = pos % 4
      const bigUnitIdx = Math.floor(pos / 4)

      if (digit === 0) {
        zeroFlag = true
        if (unitIdx === 0 && bigUnits[bigUnitIdx]) {
          result += bigUnits[bigUnitIdx]
          zeroFlag = false
        }
      } else {
        if (zeroFlag) {
          result += '零'
          zeroFlag = false
        }
        result += digits[digit] + units[unitIdx]
        if (unitIdx === 0 && bigUnits[bigUnitIdx]) {
          result += bigUnits[bigUnitIdx]
        }
      }
    }
    result += '元'
  }

  if (decPart > 0) {
    const jiao = Math.floor(decPart / 10)
    const fen = decPart % 10
    if (jiao > 0) result += digits[jiao] + '角'
    if (fen > 0) result += digits[fen] + '分'
  } else {
    result += '整'
  }

  return (amount < 0 ? '负' : '') + result
}

export function extractAmountFromText(text: string): number {
  const patterns = [
    /(\d+\.?\d*)\s*[元块毛]/,
    /[付花花了]\s*(\d+\.?\d*)/,
    /(\d+\.?\d*)/,
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) {
      return parseFloat(match[1])
    }
  }

  const chineseMatch = text.match(/[一二两三四五六七八九十百千万零\d]+/)
  if (chineseMatch) {
    return chineseToNumber(chineseMatch[0])
  }

  return 0
}
