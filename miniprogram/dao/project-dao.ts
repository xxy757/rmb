import { BaseDAO } from './base'
import { IProjectBook, IProjectRecord } from '../types/project'
import { CollectionName } from '../constants/enum'

export class ProjectBookDAO extends BaseDAO<IProjectBook> {
  constructor() {
    super(CollectionName.PROJECT_BOOKS)
  }

  async listByUser(userId: string, status?: string): Promise<IProjectBook[]> {
    const where: Record<string, any> = {
      'members.userId': userId,
    }

    if (status) {
      where.status = status
    }

    const { data } = await this.collection
      .where(where)
      .orderBy('updateTime', 'desc')
      .get()
    return data as IProjectBook[]
  }

  async isMember(projectId: string, userId: string): Promise<boolean> {
    const project = await this.findById(projectId)
    if (!project) return false
    return project.members.some(m => m.userId === userId)
  }
}

export class ProjectRecordDAO extends BaseDAO<IProjectRecord> {
  constructor() {
    super(CollectionName.PROJECT_RECORDS)
  }

  async listByProject(projectId: string, options: {
    page?: number
    pageSize?: number
    type?: string
    startDate?: string
    endDate?: string
  } = {}): Promise<{ list: IProjectRecord[]; total: number }> {
    const where: Record<string, any> = { projectId }

    if (options.type) {
      where.type = options.type
    }

    if (options.startDate && options.endDate) {
      where.date = this.db.command.gte(options.startDate)
        .and(this.db.command.lte(options.endDate))
    }

    return this.list({
      where,
      page: options.page || 1,
      pageSize: options.pageSize || 20,
      orderBy: 'date',
      order: 'desc',
    })
  }

  async getProjectStats(projectId: string): Promise<{
    totalIncome: number
    totalExpense: number
    totalReceivable: number
    totalPayable: number
  }> {
    const MAX_LIMIT = 100
    const allRecords: IProjectRecord[] = []
    let batch = 0
    let hasMore = true

    while (hasMore) {
      const { data } = await this.collection
        .where({ projectId })
        .skip(batch * MAX_LIMIT)
        .limit(MAX_LIMIT)
        .get()

      allRecords.push(...(data as IProjectRecord[]))
      hasMore = data.length === MAX_LIMIT
      batch++
    }

    let totalIncome = 0
    let totalExpense = 0
    let totalReceivable = 0
    let totalPayable = 0

    for (const record of allRecords) {
      const amount = record.amount || 0
      switch (record.type) {
        case 'income':
          totalIncome += amount
          break
        case 'expense':
          totalExpense += amount
          break
        case 'receivable':
          totalReceivable += amount
          break
        case 'payable':
          totalPayable += amount
          break
      }
    }

    return { totalIncome, totalExpense, totalReceivable, totalPayable }
  }
}

export const projectBookDAO = new ProjectBookDAO()
export const projectRecordDAO = new ProjectRecordDAO()
