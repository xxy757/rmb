export { IUser, IUserSettings, ILoginResult, UserRole, IMemberRef } from './user'
export {
  RecordType,
  AccountType,
  IRecord,
  IRecordAddParams,
  IRecordUpdateParams,
  IRecordListParams,
  IRecordListResult,
  IRecordStats,
  ICategoryBreakdown,
  IDailyBreakdown,
  StatsGroupBy,
  IStatsParams,
} from './record'
export {
  ShareMode,
  RecordStatus,
  ConfirmAction,
  SettleCycle,
  SettlementStatus,
  IShareBook,
  IShareRecord,
  IShareDetail,
  IConfirmation,
  ISettlement,
  ISettlementItem,
  IShareStats,
  IMemberContribution,
} from './share'
export {
  ProjectType,
  ProjectStatus,
  ProjectRecordType,
  MemberPermission,
  IProjectBook,
  IProjectConfig,
  IProjectCategory,
  IProjectRecord,
  IProjectDashboard,
  IInvoiceConfig,
} from './project'
export {
  IParseResult,
  IVoiceTemplate,
  IKeywordMap,
  IAccountKeywordMap,
  ITypeKeywordMap,
  INlpParseOptions,
  IVoiceTemplateListParams,
  IVoiceTemplateListResult,
} from './voice'

export interface IApiResponse<T = any> {
  code: number
  message: string
  data: T
  timestamp: number
}

export interface IPaginationParams {
  page: number
  pageSize: number
}

export interface IPaginationResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}
