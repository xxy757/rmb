export interface IParseResult {
  type: 'income' | 'expense'
  amount: number
  categoryId: string
  categoryName?: string
  account?: string
  date: string
  note: string
  confidence: number
}

export interface IVoiceTemplate {
  _id: string
  userId: string
  phrase: string
  parsed: IParseResult
  useCount: number
  updateTime: Date
}

export interface IKeywordMap {
  keywords: string[]
  categoryId: string
  categoryName: string
}

export interface IAccountKeywordMap {
  keywords: string[]
  account: string
}

export interface ITypeKeywordMap {
  expenseKeywords: string[]
  incomeKeywords: string[]
}

export interface INlpParseOptions {
  text: string
  userId?: string
  customKeywords?: IKeywordMap[]
}

export interface IVoiceTemplateListParams {
  page: number
  pageSize: number
}

export interface IVoiceTemplateListResult {
  list: IVoiceTemplate[]
  total: number
}
