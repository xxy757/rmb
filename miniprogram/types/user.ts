export interface IUser {
  _id: string
  openid: string
  unionId?: string
  nickname: string
  avatar: string
  phone?: string
  gender: 0 | 1 | 2
  settings: IUserSettings
  createTime: Date
  updateTime: Date
}

export interface IUserSettings {
  theme: 'light' | 'dark'
  currency: string
  offlineMode: boolean
  defaultAccountId?: string
  budgetAlertEnabled: boolean
  budgetAlertThreshold: number
}

export interface ILoginResult {
  token: string
  userId: string
  isNew: boolean
}

export type UserRole = 'admin' | 'member' | 'viewer'

export interface IMemberRef {
  userId: string
  role: UserRole
  joinTime: Date
  nickname?: string
  avatar?: string
}
