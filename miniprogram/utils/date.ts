export function formatDate(date: Date | string, format: string = 'YYYY-MM-DD'): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  const seconds = String(d.getSeconds()).padStart(2, '0')

  return format
    .replace('YYYY', String(year))
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds)
}

export function getMonthRange(year: number, month: number): { start: string; end: string } {
  const startDate = new Date(year, month - 1, 1)
  const endDate = new Date(year, month, 0)
  return {
    start: formatDate(startDate),
    end: formatDate(endDate),
  }
}

export function getCurrentMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function parseRelativeDate(text: string): string | null {
  const now = new Date()
  const today = formatDate(now)

  if (/今天|今日/.test(text)) return today
  if (/昨天|昨日/.test(text)) {
    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)
    return formatDate(yesterday)
  }
  if (/前天/.test(text)) {
    const dayBefore = new Date(now)
    dayBefore.setDate(dayBefore.getDate() - 2)
    return formatDate(dayBefore)
  }

  const fullDateMatch = text.match(/(\d{4})年(\d{1,2})月(\d{1,2})[号日]/)
  if (fullDateMatch) {
    const y = parseInt(fullDateMatch[1], 10)
    const m = parseInt(fullDateMatch[2], 10)
    const d = parseInt(fullDateMatch[3], 10)
    return formatDate(new Date(y, m - 1, d))
  }

  const monthDayMatch = text.match(/(\d{1,2})月(\d{1,2})[号日]/)
  if (monthDayMatch) {
    const m = parseInt(monthDayMatch[1], 10)
    const d = parseInt(monthDayMatch[2], 10)
    return formatDate(new Date(now.getFullYear(), m - 1, d))
  }

  return null
}

export function getDaysBetween(start: string, end: string): number {
  const startDate = new Date(start)
  const endDate = new Date(end)
  const diff = endDate.getTime() - startDate.getTime()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

export function getWeekRange(date: string): { start: string; end: string } {
  const d = new Date(date)
  const day = d.getDay() || 7
  const monday = new Date(d)
  monday.setDate(d.getDate() - day + 1)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  return {
    start: formatDate(monday),
    end: formatDate(sunday),
  }
}

export function isToday(date: string): boolean {
  return date === formatDate(new Date())
}

export function getRelativeTimeLabel(date: string): string {
  if (isToday(date)) return '今天'
  const today = new Date()
  const todayStr = formatDate(today)
  const todayDate = new Date(todayStr)
  const targetDate = new Date(date)
  const diff = todayDate.getTime() - targetDate.getTime()
  const days = Math.round(diff / (1000 * 60 * 60 * 24))
  if (days === 1) return '昨天'
  if (days === 2) return '前天'
  if (days <= 7) return `${days}天前`
  return date
}
