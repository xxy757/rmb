import { shareBookDAO, shareRecordDAO, settlementDAO } from '../dao/share-dao'
import { IShareBook, IShareRecord, IShareDetail, IConfirmation, ISettlementItem } from '../types/share'

const MAX_INVITE_CODE_RETRIES = 5

async function generateInviteCode(retries: number = MAX_INVITE_CODE_RETRIES): Promise<string> {
  if (retries <= 0) {
    throw new Error('邀请码生成失败，请稍后重试')
  }

  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const array = new Uint8Array(8)
  crypto.getRandomValues(array)
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[array[i] % chars.length]
  }

  const existing = await shareBookDAO.findByInviteCode(code)
  if (existing) {
    return generateInviteCode(retries - 1)
  }
  return code
}

export class ShareService {
  async createBook(userId: string, data: {
    name: string
    cover?: string
    settleCycle?: 'monthly' | 'weekly' | 'custom'
  }): Promise<{ bookId: string; inviteCode: string }> {
    let inviteCode: string
    try {
      inviteCode = await generateInviteCode()
    } catch (e) {
      throw new Error('创建账本失败，邀请码生成异常，请重试')
    }
    const book: Omit<IShareBook, '_id'> = {
      name: data.name,
      cover: data.cover || '',
      createBy: userId,
      members: [{
        userId,
        role: 'admin',
        joinTime: new Date(),
      }],
      inviteCode,
      settleCycle: data.settleCycle || 'monthly',
      createTime: new Date(),
      updateTime: new Date(),
    }

    const bookId = await shareBookDAO.add(book)
    return { bookId, inviteCode }
  }

  async joinBook(userId: string, inviteCode: string): Promise<string> {
    const book = await shareBookDAO.findByInviteCode(inviteCode)
    if (!book) throw new Error('邀请码无效或已过期')

    const isMember = book.members.some(m => m.userId === userId)
    if (isMember) throw new Error('已是该账本成员')

    const newMembers = [...book.members, {
      userId,
      role: 'member' as const,
      joinTime: new Date(),
    }]

    await shareBookDAO.update(book._id, { members: newMembers } as Partial<IShareBook>)
    return book._id
  }

  async addRecord(userId: string, data: {
    bookId: string
    type: 'income' | 'expense'
    amount: number
    categoryId: string
    isCommon: boolean
    shareMode?: 'average' | 'ratio' | 'fixed'
    shareDetails?: IShareDetail[]
    date?: string
    note?: string
  }): Promise<string> {
    const isMember = await shareBookDAO.isMember(data.bookId, userId)
    if (!isMember) throw new Error('不是该账本成员')

    const book = await shareBookDAO.findById(data.bookId)
    if (!book) throw new Error('账本不存在')

    const confirmations: IConfirmation[] = [{
      userId,
      status: 'confirmed',
      time: new Date(),
    }]

    const status = data.isCommon ? 'pending' : 'confirmed'

    let shareDetails = data.shareDetails || []
    if (data.isCommon && data.shareMode === 'average' && shareDetails.length === 0) {
      const shareAmount = Math.round((data.amount / book.members.length) * 100) / 100
      shareDetails = book.members.map(m => ({
        userId: m.userId,
        amount: shareAmount,
      }))
    }

    const record: Omit<IShareRecord, '_id'> = {
      bookId: data.bookId,
      userId,
      type: data.type,
      amount: data.amount,
      categoryId: data.categoryId,
      shareMode: data.shareMode || 'average',
      shareDetails,
      isCommon: data.isCommon,
      status,
      confirmations,
      date: data.date || new Date().toISOString().split('T')[0],
      note: data.note || '',
      createTime: new Date(),
      updateTime: new Date(),
    }

    return shareRecordDAO.add(record)
  }

  async confirmRecord(userId: string, recordId: string, action: 'confirmed' | 'disputed'): Promise<boolean> {
    const record = await shareRecordDAO.findById(recordId)
    if (!record) throw new Error('记录不存在')

    const existingConfirm = record.confirmations.find(c => c.userId === userId)
    if (existingConfirm) throw new Error('已确认过此记录')

    const newConfirmations = [...record.confirmations, {
      userId,
      status: action,
      time: new Date(),
    }]

    const updateData: Partial<IShareRecord> = {
      confirmations: newConfirmations,
    }

    if (action === 'disputed') {
      updateData.status = 'disputed'
    } else {
      const book = await shareBookDAO.findById(record.bookId)
      if (book) {
        const allConfirmed = book.members.every(m =>
          newConfirmations.some(c => c.userId === m.userId && c.status === 'confirmed')
        )
        if (allConfirmed) {
          updateData.status = 'confirmed'
        }
      }
    }

    return shareRecordDAO.update(recordId, updateData)
  }

  async calculateSettlement(bookId: string, period: string): Promise<ISettlementItem[]> {
    const book = await shareBookDAO.findById(bookId)
    if (!book) throw new Error('账本不存在')

    const [year, month] = period.split('-').map(Number)
    const startDate = new Date(year, month - 1, 1).toISOString().split('T')[0]
    const endDate = new Date(year, month, 0).toISOString().split('T')[0]

    const { list: records } = await shareRecordDAO.listByBook(bookId, {
      status: 'confirmed',
      isCommon: true,
      pageSize: 1000,
    })

    const filteredRecords = records.filter(r =>
      r.date >= startDate && r.date <= endDate
    )

    const netBalance = new Map<string, number>()

    for (const member of book.members) {
      netBalance.set(member.userId, 0)
    }

    for (const record of filteredRecords) {
      for (const detail of record.shareDetails) {
        const current = netBalance.get(detail.userId) || 0
        if (record.type === 'expense') {
          netBalance.set(detail.userId, current - detail.amount)
        } else {
          netBalance.set(detail.userId, current + detail.amount)
        }
      }

      const paidBy = netBalance.get(record.userId) || 0
      netBalance.set(record.userId, paidBy + record.amount)
    }

    const creditors: { userId: string; amount: number }[] = []
    const debtors: { userId: string; amount: number }[] = []

    netBalance.forEach((balance, userId) => {
      if (balance > 0.01) {
        creditors.push({ userId, amount: balance })
      } else if (balance < -0.01) {
        debtors.push({ userId, amount: Math.abs(balance) })
      }
    })

    creditors.sort((a, b) => b.amount - a.amount)
    debtors.sort((a, b) => b.amount - a.amount)

    const items: ISettlementItem[] = []
    let i = 0, j = 0

    while (i < debtors.length && j < creditors.length) {
      const amount = Math.min(debtors[i].amount, creditors[j].amount)
      if (amount > 0.01) {
        items.push({
          fromUserId: debtors[i].userId,
          toUserId: creditors[j].userId,
          amount: Math.round(amount * 100) / 100,
          isPaid: false,
        })
      }

      debtors[i].amount -= amount
      creditors[j].amount -= amount

      if (debtors[i].amount < 0.01) i++
      if (creditors[j].amount < 0.01) j++
    }

    return items
  }
}

export const shareService = new ShareService()
