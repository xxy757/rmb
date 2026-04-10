import { IMemberRef } from './user'
import { RecordType } from './record'

export type ShareMode = 'average' | 'ratio' | 'fixed'

export type RecordStatus = 'pending' | 'confirmed' | 'disputed'

export type ConfirmAction = 'confirmed' | 'disputed'

export type SettleCycle = 'monthly' | 'weekly' | 'custom'

export type SettlementStatus = 'pending' | 'partially_paid' | 'paid'

export interface IShareBook {
  _id: string
  name: string
  cover?: string
  createBy: string
  members: IMemberRef[]
  inviteCode: string
  settleCycle: SettleCycle
  createTime: Date
  updateTime: Date
}

export interface IShareRecord {
  _id: string
  bookId: string
  userId: string
  nickname?: string
  avatar?: string
  type: RecordType
  amount: number
  categoryId: string
  categoryName?: string
  shareMode: ShareMode
  shareDetails: IShareDetail[]
  isCommon: boolean
  status: RecordStatus
  confirmations: IConfirmation[]
  date: string
  note: string
  createTime: Date
  updateTime: Date
}

export interface IShareDetail {
  userId: string
  nickname?: string
  amount: number
  ratio?: number
}

export interface IConfirmation {
  userId: string
  nickname?: string
  status: ConfirmAction
  time: Date
}

export interface ISettlement {
  _id: string
  bookId: string
  period: string
  items: ISettlementItem[]
  status: SettlementStatus
  totalExpense: number
  totalIncome: number
  createTime: Date
}

export interface ISettlementItem {
  fromUserId: string
  fromNickname?: string
  toUserId: string
  toNickname?: string
  amount: number
  isPaid: boolean
  paidTime?: Date
}

export interface IShareStats {
  totalExpense: number
  totalIncome: number
  memberContributions: IMemberContribution[]
}

export interface IMemberContribution {
  userId: string
  nickname: string
  avatar: string
  paidAmount: number
  shareAmount: number
  balance: number
}
