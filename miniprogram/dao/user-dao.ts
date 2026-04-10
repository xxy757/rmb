import { BaseDAO } from './base'
import { IUser } from '../types/user'
import { CollectionName } from '../constants/enum'

export class UserDAO extends BaseDAO<IUser> {
  constructor() {
    super(CollectionName.USERS)
  }

  async findByOpenid(openid: string): Promise<IUser | null> {
    const { data } = await this.collection
      .where({ openid })
      .limit(1)
      .get()
    return data.length > 0 ? (data[0] as IUser) : null
  }

  async createUser(params: {
    openid: string
    nickname: string
    avatar: string
    gender?: 0 | 1 | 2
  }): Promise<string> {
    const existing = await this.findByOpenid(params.openid)
    if (existing) {
      return existing._id
    }

    const user: Omit<IUser, '_id'> = {
      openid: params.openid,
      nickname: params.nickname || '微信用户',
      avatar: params.avatar || '',
      gender: params.gender || 0,
      settings: {
        theme: 'light',
        currency: 'CNY',
        offlineMode: false,
        budgetAlertEnabled: true,
        budgetAlertThreshold: 80,
      },
      createTime: new Date(),
      updateTime: new Date(),
    }

    return this.add(user)
  }

  async updateProfile(userId: string, data: { nickname?: string; avatar?: string }): Promise<boolean> {
    return this.update(userId, data as Partial<IUser>)
  }

  async updateSettings(userId: string, settings: Partial<IUser['settings']>): Promise<boolean> {
    const user = await this.findById(userId)
    if (!user) return false

    const mergedSettings = { ...user.settings, ...settings }
    return this.update(userId, { settings: mergedSettings } as Partial<IUser>)
  }
}

export const userDAO = new UserDAO()
