export type RecordType = 'income' | 'expense'

export type AccountType = 'wechat' | 'alipay' | 'cash' | 'bank_card' | 'other'

export interface IRecord {
  _id: string
  userId: string
  type: RecordType
  amount: number
  categoryId: string
  categoryName?: string
  categoryIcon?: string
  account: AccountType
  date: string
  note: string
  tags?: string[]
  attachmentIds?: string[]
  createTime: Date
  updateTime: Date
}

export interface IRecordAddParams {
  type: RecordType
  amount: number
  categoryId: string
  categoryName?: string
  categoryIcon?: string
  account?: AccountType
  date?: string
  note?: string
  tags?: string[]
  attachmentIds?: string[]
}

export interface IRecordUpdateParams {
  recordId: string
  type?: RecordType
  amount?: number
  categoryId?: string
  account?: AccountType
  date?: string
  note?: string
  tags?: string[]
}

export interface IRecordListParams {
  page: number
  pageSize: number
  month?: string
  categoryId?: string
  keyword?: string
  type?: RecordType
  startDate?: string
  endDate?: string
}

export interface IRecordListResult {
  list: IRecord[]
  total: number
  page: number
  pageSize: number
}

export interface IRecordStats {
  totalIncome: number
  totalExpense: number
  balance: number
  categoryBreakdown: ICategoryBreakdown[]
  dailyBreakdown: IDailyBreakdown[]
}

export interface ICategoryBreakdown {
  categoryId: string
  categoryName: string
  categoryIcon: string
  amount: number
  percentage: number
  count: number
}

export interface IDailyBreakdown {
  date: string
  income: number
  expense: number
}

export type StatsGroupBy = 'day' | 'week' | 'month' | 'year'

export interface IStatsParams {
  startDate: string
  endDate: string
  groupBy: StatsGroupBy
  type?: RecordType
}
