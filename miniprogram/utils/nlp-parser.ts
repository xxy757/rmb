import { IParseResult } from '../types/voice'
import { CATEGORY_KEYWORD_MAP, ACCOUNT_KEYWORD_MAP, TYPE_KEYWORD_MAP } from '../constants/keyword-map'
import { chineseToNumber } from './number'
import { parseRelativeDate } from './date'

export function parseInput(text: string): IParseResult {
  const result: Partial<IParseResult> = {}

  result.amount = extractAmount(text)
  result.type = detectType(text)
  result.categoryId = matchCategory(text)
  result.account = extractAccount(text)
  result.date = extractDate(text)
  result.note = extractNote(text, result)
  result.confidence = calculateConfidence(result)

  return result as IParseResult
}

function extractAmount(text: string): number {
  // 优先匹配带金额单位的数字（如 "200元"、"35块"）
  const amountWithUnit = text.match(/(\d+\.?\d*)\s*[元块]/)
  if (amountWithUnit) {
    return parseFloat(amountWithUnit[1])
  }

  // 匹配 "花了/用了/支出/收入...X元" 格式中的数字
  const amountAfterVerb = text.match(/(?:花|用|支出|收入|赚|得|付|给|借|还|转账).*?(\d+\.?\d*)/)
  if (amountAfterVerb) {
    return parseFloat(amountAfterVerb[1])
  }

  // 匹配末尾的数字（如 "打车35"）
  const amountAtEnd = text.match(/(\d+\.?\d*)\s*$/)
  if (amountAtEnd) {
    return parseFloat(amountAtEnd[1])
  }

  // 最后尝试匹配任意数字
  const anyNumber = text.match(/(\d+\.?\d*)/)
  if (anyNumber) {
    return parseFloat(anyNumber[1])
  }

  // 中文数字
  const chineseMatch = text.match(/([零一二两三四五六七八九十百千万]+[十百千万]?[零一二两三四五六七八九十百千万]*)/)
  if (chineseMatch) {
    return chineseToNumber(chineseMatch[1])
  }

  return 0
}

function detectType(text: string): 'income' | 'expense' {
  const { expenseKeywords, incomeKeywords } = TYPE_KEYWORD_MAP

  let incomeScore = 0
  let expenseScore = 0

  for (const keyword of incomeKeywords) {
    if (text.includes(keyword)) incomeScore++
  }

  for (const keyword of expenseKeywords) {
    if (text.includes(keyword)) expenseScore++
  }

  return incomeScore > expenseScore ? 'income' : 'expense'
}

function matchCategory(text: string): string {
  let bestMatch = 'other_expense'
  let maxScore = 0

  for (const mapping of CATEGORY_KEYWORD_MAP) {
    for (const keyword of mapping.keywords) {
      if (text.includes(keyword)) {
        const score = keyword.length
        if (score > maxScore) {
          maxScore = score
          bestMatch = mapping.categoryId
        }
      }
    }
  }

  return bestMatch
}

function extractAccount(text: string): string | undefined {
  for (const mapping of ACCOUNT_KEYWORD_MAP) {
    for (const keyword of mapping.keywords) {
      if (text.includes(keyword)) {
        return mapping.account
      }
    }
  }
  return undefined
}

function extractDate(text: string): string {
  const relativeDate = parseRelativeDate(text)
  if (relativeDate) return relativeDate

  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function extractNote(text: string, parsed: Partial<IParseResult>): string {
  let note = text

  const amountPatterns = [
    /\d+\.?\d*\s*[元块毛]/g,
    /[零一二两三四五六七八九十百千万]+[十百千万]?[零一二两三四五六七八九十百千万]*[元块]/g,
  ]
  for (const pattern of amountPatterns) {
    note = note.replace(pattern, '')
  }

  const datePatterns = [
    /今天|昨天|前天|今日|昨日/g,
    /\d{1,2}月\d{1,2}[号日]/g,
    /\d{4}年\d{1,2}月\d{1,2}[号日]/g,
  ]
  for (const pattern of datePatterns) {
    note = note.replace(pattern, '')
  }

  const typeKeywords = ['花', '付', '支出', '买了', '消费', '花费', '给了', '收入', '赚', '到账', '入账', '收到']
  for (const keyword of typeKeywords) {
    note = note.replace(new RegExp(keyword, 'g'), '')
  }

  const accountKeywords = ['微信', '支付宝', '现金', '银行卡']
  for (const keyword of accountKeywords) {
    note = note.replace(new RegExp(keyword, 'g'), '')
  }

  return note.replace(/\s+/g, ' ').trim()
}

function calculateConfidence(parsed: Partial<IParseResult>): number {
  let score = 0
  let total = 0

  total++
  if (parsed.amount && parsed.amount > 0) score++

  total++
  if (parsed.type) score++

  total++
  if (parsed.categoryId && parsed.categoryId !== 'other_expense') score++

  total++
  if (parsed.date) score++

  return total > 0 ? Math.round((score / total) * 100) : 0
}
