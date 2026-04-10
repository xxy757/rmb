import { IMemberRef } from './user'

export type ProjectType = 'renovation' | 'wedding' | 'outsourcing' | 'event' | 'travel' | 'other'

export type ProjectStatus = 'active' | 'paused' | 'completed' | 'archived'

export type ProjectRecordType = 'income' | 'expense' | 'receivable' | 'payable'

export type MemberPermission = 'view' | 'record' | 'export' | 'manage'

export interface IProjectBook {
  _id: string
  name: string
  type: ProjectType
  startDate: string
  endDate?: string
  totalBudget?: number
  status: ProjectStatus
  ownerId: string
  members: IMemberRef[]
  config: IProjectConfig
  createTime: Date
  updateTime: Date
}

export interface IProjectConfig {
  categories: IProjectCategory[]
  logo?: string
  companyTitle?: string
  templateId?: string
}

export interface IProjectCategory {
  id: string
  name: string
  icon: string
  type: 'income' | 'expense'
  isCustom: boolean
}

export interface IProjectRecord {
  _id: string
  projectId: string
  userId: string
  nickname?: string
  type: ProjectRecordType
  amount: number
  categoryId: string
  categoryName?: string
  isPaid: boolean
  attachment: string[]
  date: string
  note: string
  createTime: Date
  updateTime: Date
}

export interface IProjectDashboard {
  totalIncome: number
  totalExpense: number
  grossProfit: number
  grossMargin: number
  budgetProgress: number
  totalReceivable: number
  totalPayable: number
  recentRecords: IProjectRecord[]
  categoryBreakdown: {
    categoryId: string
    categoryName: string
    amount: number
    percentage: number
  }[]
}

export interface IInvoiceConfig {
  projectId: string
  startDate: string
  endDate: string
  format: 'pdf' | 'excel'
  includeCost: boolean
  companyTitle?: string
  logo?: string
}
