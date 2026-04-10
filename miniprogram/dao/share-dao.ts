import { BaseDAO } from './base'
import { IShareBook, IShareRecord, ISettlement } from '../types/share'
import { CollectionName } from '../constants/enum'

export class ShareBookDAO extends BaseDAO<IShareBook> {
  constructor() {
    super(CollectionName.SHARE_BOOKS)
  }

  async listByUser(userId: string): Promise<IShareBook[]> {
    const { data } = await this.collection
      .where({
        'members.userId': userId,
      })
      .orderBy('updateTime', 'desc')
      .get()
    return data as IShareBook[]
  }

  async findByInviteCode(inviteCode: string): Promise<IShareBook | null> {
    const { data } = await this.collection
      .where({ inviteCode })
      .limit(1)
      .get()
    return data.length > 0 ? (data[0] as IShareBook) : null
  }

  async isMember(bookId: string, userId: string): Promise<boolean> {
    const book = await this.findById(bookId)
    if (!book) return false
    return book.members.some(m => m.userId === userId)
  }

  async isAdmin(bookId: string, userId: string): Promise<boolean> {
    const book = await this.findById(bookId)
    if (!book) return false
    const member = book.members.find(m => m.userId === userId)
    return member?.role === 'admin'
  }
}

export class ShareRecordDAO extends BaseDAO<IShareRecord> {
  constructor() {
    super(CollectionName.SHARE_RECORDS)
  }

  async listByBook(bookId: string, options: {
    page?: number
    pageSize?: number
    status?: string
    isCommon?: boolean
  } = {}): Promise<{ list: IShareRecord[]; total: number }> {
    const where: Record<string, any> = { bookId }

    if (options.status) {
      where.status = options.status
    }

    if (options.isCommon !== undefined) {
      where.isCommon = options.isCommon
    }

    return this.list({
      where,
      page: options.page || 1,
      pageSize: options.pageSize || 20,
      orderBy: 'createTime',
      order: 'desc',
    })
  }

  async listPendingByBook(bookId: string): Promise<IShareRecord[]> {
    const { data } = await this.collection
      .where({
        bookId,
        status: 'pending',
        isCommon: true,
      })
      .orderBy('createTime', 'desc')
      .get()
    return data as IShareRecord[]
  }
}

export class SettlementDAO extends BaseDAO<ISettlement> {
  constructor() {
    super(CollectionName.SETTLEMENTS)
  }

  async findByBookAndPeriod(bookId: string, period: string): Promise<ISettlement | null> {
    const { data } = await this.collection
      .where({ bookId, period })
      .limit(1)
      .get()
    return data.length > 0 ? (data[0] as ISettlement) : null
  }

  async listByBook(bookId: string): Promise<ISettlement[]> {
    const { data } = await this.collection
      .where({ bookId })
      .orderBy('createTime', 'desc')
      .get()
    return data as ISettlement[]
  }
}

export const shareBookDAO = new ShareBookDAO()
export const shareRecordDAO = new ShareRecordDAO()
export const settlementDAO = new SettlementDAO()
