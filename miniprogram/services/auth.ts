import { userDAO } from '../dao/user-dao'
import { ILoginResult, IUser } from '../types/user'
import { setStorage, getStorage } from '../utils/storage'

const USER_STORAGE_KEY = 'current_user'

export class AuthService {
  private currentUser: IUser | null = null

  async login(): Promise<ILoginResult> {
    const { code } = await wx.login()

    const loginResult = await wx.cloud.callFunction({
      name: 'user_login',
      data: { code },
    })

    const result = (loginResult.result as any)

    if (result.code !== 0) {
      throw new Error(result.message || '登录失败')
    }

    const { userId, isNew } = result.data

    const user = await userDAO.findById(userId)
    if (user) {
      this.setCurrentUser(user)
    }

    return { token: result.data.token || '', userId, isNew }
  }

  async getUserProfile(): Promise<IUser> {
    if (this.currentUser) {
      return this.currentUser
    }

    const cached = getStorage<IUser>(USER_STORAGE_KEY)
    if (cached) {
      this.currentUser = cached
      return cached
    }

    throw new Error('用户未登录')
  }

  setCurrentUser(user: IUser): void {
    this.currentUser = user
    setStorage(USER_STORAGE_KEY, user)
  }

  clearCurrentUser(): void {
    this.currentUser = null
    setStorage(USER_STORAGE_KEY, null)
  }

  isLoggedIn(): boolean {
    return this.currentUser !== null
  }

  getCurrentUserId(): string | null {
    return this.currentUser?._id || null
  }

  async updateProfile(data: { nickname?: string; avatar?: string }): Promise<boolean> {
    const user = await this.getUserProfile()
    const success = await userDAO.updateProfile(user._id, data)
    if (success) {
      Object.assign(this.currentUser!, data)
      this.setCurrentUser(this.currentUser!)
    }
    return success
  }

  async checkSession(): Promise<boolean> {
    try {
      await wx.checkSession()
      return this.isLoggedIn()
    } catch {
      return false
    }
  }
}

export const authService = new AuthService()
