type Db = any
type CollectionReference = any
type Query = any

export class BaseDAO<T extends Record<string, any>> {
  protected db: Db
  protected collection: CollectionReference
  protected collectionName: string

  constructor(collectionName: string) {
    this.db = wx.cloud.database()
    this.collection = this.db.collection(collectionName)
    this.collectionName = collectionName
  }

  protected assertOwnership(record: T | null, userId: string, userIdField: string = 'userId'): T {
    if (!record) throw Object.assign(new Error('资源不存在'), { code: 2002 })
    if ((record as any)[userIdField] !== userId) {
      throw Object.assign(new Error('无权访问此资源'), { code: 2001 })
    }
    return record
  }

  async findById(id: string): Promise<T | null> {
    try {
      const { data } = await this.collection.doc(id).get()
      return data as T
    } catch (e: any) {
      if (e.errCode === -1 || e.message?.includes('not exist')) {
        return null
      }
      throw e
    }
  }

  async add(data: Omit<T, '_id'> & { createTime?: Date; updateTime?: Date }): Promise<string> {
    const now = new Date()
    const record = {
      ...data,
      createTime: now,
      updateTime: now,
    }
    const { _id } = await this.collection.add({ data: record })
    return _id
  }

  async update(id: string, data: Partial<T>): Promise<boolean> {
    const updateData = {
      ...data,
      updateTime: new Date(),
    }
    delete (updateData as any)._id
    delete (updateData as any).createTime
    await this.collection.doc(id).update({ data: updateData })
    return true
  }

  async remove(id: string): Promise<boolean> {
    await this.collection.doc(id).remove()
    return true
  }

  async list(options: {
    where?: Record<string, any>
    page?: number
    pageSize?: number
    orderBy?: string
    order?: 'asc' | 'desc'
  } = {}): Promise<{ list: T[]; total: number }> {
    const {
      where = {},
      page = 1,
      pageSize = 20,
      orderBy = 'createTime',
      order = 'desc',
    } = options

    const skip = (page - 1) * pageSize
    const query = this.collection.where(where)

    const countResult = await query.count()
    const total = countResult.total

    const { data } = await query
      .orderBy(orderBy, order)
      .skip(skip)
      .limit(pageSize)
      .get()

    return { list: data as T[], total }
  }

  async count(where: Record<string, any> = {}): Promise<number> {
    const { total } = await this.collection.where(where).count()
    return total
  }

  async exists(where: Record<string, any>): Promise<boolean> {
    const count = await this.count(where)
    return count > 0
  }

  async batchAdd(records: Omit<T, '_id'>[]): Promise<string[]> {
    const ids: string[] = []
    for (const record of records) {
      const id = await this.add(record)
      ids.push(id)
    }
    return ids
  }

  protected async runTransaction<T>(
    fn: (transaction: any) => Promise<T>
  ): Promise<T> {
    const transaction = await this.db.startTransaction()
    try {
      const result = await fn(transaction)
      await transaction.commit()
      return result
    } catch (e) {
      await transaction.rollback()
      throw e
    }
  }
}
