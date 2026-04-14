import { recordDAO } from '../dao/record-dao'
import { IRecord, IRecordAddParams, IRecordUpdateParams, IRecordListParams, IRecordListResult, IRecordStats, IStatsParams } from '../types/record'
import { isValidAmount, isValidRecordType, isValidDate, sanitizeString } from '../utils/validator'
import { formatDate } from '../utils/date'

export class RecordService {
  async addRecord(userId: string, params: IRecordAddParams): Promise<string> {
    if (!isValidAmount(params.amount)) {
      throw new Error('金额无效')
    }

    if (!isValidRecordType(params.type)) {
      throw new Error('收支类型无效')
    }

    const record: Omit<IRecord, '_id'> = {
      userId,
      type: params.type,
      amount: params.amount,
      categoryId: params.categoryId,
      categoryName: params.categoryName || '',
      categoryIcon: params.categoryIcon || '',
      account: params.account || 'cash',
      date: params.date || formatDate(new Date()),
      note: sanitizeString(params.note || ''),
      tags: params.tags || [],
      attachmentIds: params.attachmentIds || [],
      createTime: new Date(),
      updateTime: new Date(),
    }

    return recordDAO.add(record)
  }

  async updateRecord(userId: string, params: IRecordUpdateParams): Promise<boolean> {
    const existing = await recordDAO.findById(params.recordId)
    if (!existing) {
      throw new Error('记录不存在')
    }
    if (existing.userId !== userId) {
      throw new Error('无权修改此记录')
    }

    const updateData: Partial<IRecord> = {}
    if (params.type !== undefined) {
      if (!isValidRecordType(params.type)) throw new Error('收支类型无效')
      updateData.type = params.type
    }
    if (params.amount !== undefined) {
      if (!isValidAmount(params.amount)) throw new Error('金额无效')
      updateData.amount = params.amount
    }
    if (params.categoryId !== undefined) updateData.categoryId = params.categoryId
    if (params.account !== undefined) updateData.account = params.account
    if (params.date !== undefined) {
      if (!isValidDate(params.date)) throw new Error('日期格式无效')
      updateData.date = params.date
    }
    if (params.note !== undefined) updateData.note = sanitizeString(params.note)
    if (params.tags !== undefined) updateData.tags = params.tags

    return recordDAO.update(params.recordId, updateData)
  }

  async deleteRecord(userId: string, recordId: string): Promise<boolean> {
    const existing = await recordDAO.findById(recordId)
    if (!existing) {
      throw new Error('记录不存在')
    }
    if (existing.userId !== userId) {
      throw new Error('无权删除此记录')
    }
    return recordDAO.remove(recordId)
  }

  async listRecords(userId: string, params: IRecordListParams): Promise<IRecordListResult> {
    return recordDAO.listByUser(userId, params)
  }

  async getStats(userId: string, params: IStatsParams): Promise<IRecordStats> {
    return recordDAO.getStatsByUser(userId, params.startDate, params.endDate)
  }
}

export const recordService = new RecordService()
