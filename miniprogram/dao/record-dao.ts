import { BaseDAO } from './base'
import { IRecord, IRecordListParams, IRecordListResult, IRecordStats, ICategoryBreakdown, IDailyBreakdown } from '../types/record'
import { CollectionName, DEFAULT_PAGE_SIZE } from '../constants/enum'

export class RecordDAO extends BaseDAO<IRecord> {
  constructor() {
    super(CollectionName.PERSONAL_RECORDS)
  }

  async listByUser(userId: string, params: IRecordListParams): Promise<IRecordListResult> {
    const where: Record<string, any> = { userId }

    if (params.month) {
      const [year, month] = params.month.split('-').map(Number)
      const startDate = new Date(year, month - 1, 1)
      const endDate = new Date(year, month, 0, 23, 59, 59)
      where.date = this.db.command.gte(this.formatDate(startDate))
        .and(this.db.command.lte(this.formatDate(endDate)))
    }

    if (params.startDate && params.endDate) {
      where.date = this.db.command.gte(params.startDate)
        .and(this.db.command.lte(params.endDate))
    }

    if (params.categoryId) {
      where.categoryId = params.categoryId
    }

    if (params.type) {
      where.type = params.type
    }

    if (params.keyword) {
      const escaped = params.keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      where.note = this.db.command.RegExp({
        regexp: escaped,
        options: 'i',
      })
    }

    const pageSize = Math.min(params.pageSize || DEFAULT_PAGE_SIZE, 100)
    const result = await this.list({
      where,
      page: params.page,
      pageSize,
      orderBy: 'date',
      order: 'desc',
    })

    return {
      list: result.list,
      total: result.total,
      page: params.page,
      pageSize,
    }
  }

  async getStatsByUser(userId: string, startDate: string, endDate: string): Promise<IRecordStats> {
    const where: Record<string, any> = {
      userId,
      date: this.db.command.gte(startDate).and(this.db.command.lte(endDate)),
    }

    const MAX_LIMIT = 100
    const allRecords: IRecord[] = []
    let batch = 0
    let hasMore = true

    while (hasMore) {
      const { data } = await this.collection
        .where(where)
        .skip(batch * MAX_LIMIT)
        .limit(MAX_LIMIT)
        .get()

      allRecords.push(...(data as IRecord[]))
      hasMore = data.length === MAX_LIMIT
      batch++
    }

    let totalIncome = 0
    let totalExpense = 0
    const categoryMap = new Map<string, ICategoryBreakdown>()
    const dailyMap = new Map<string, IDailyBreakdown>()

    for (const record of allRecords) {
      const amount = record.amount || 0

      if (record.type === 'income') {
        totalIncome += amount
      } else {
        totalExpense += amount
      }

      const catKey = record.categoryId
      if (!categoryMap.has(catKey)) {
        categoryMap.set(catKey, {
          categoryId: record.categoryId,
          categoryName: record.categoryName || '',
          categoryIcon: record.categoryIcon || '',
          amount: 0,
          percentage: 0,
          count: 0,
        })
      }
      const catBreakdown = categoryMap.get(catKey)!
      catBreakdown.amount += amount
      catBreakdown.count += 1

      const dayKey = record.date
      if (!dailyMap.has(dayKey)) {
        dailyMap.set(dayKey, { date: dayKey, income: 0, expense: 0 })
      }
      const dailyBreakdown = dailyMap.get(dayKey)!
      if (record.type === 'income') {
        dailyBreakdown.income += amount
      } else {
        dailyBreakdown.expense += amount
      }
    }

    const categoryBreakdown = Array.from(categoryMap.values())
    const totalForPercentage = totalIncome + totalExpense
    categoryBreakdown.forEach(cat => {
      cat.percentage = totalForPercentage > 0
        ? Math.round((cat.amount / totalForPercentage) * 10000) / 100
        : 0
    })

    return {
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      categoryBreakdown: categoryBreakdown.sort((a, b) => b.amount - a.amount),
      dailyBreakdown: Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
    }
  }

  private formatDate(date: Date): string {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
}

export const recordDAO = new RecordDAO()
