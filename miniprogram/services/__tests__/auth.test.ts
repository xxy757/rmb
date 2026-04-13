import { AuthService } from '../auth'

jest.mock('../../dao/user-dao', () => {
  const mockFindByOpenid = jest.fn()
  const mockCreateUser = jest.fn()
  const mockUpdateProfile = jest.fn()
  const mockUpdateSettings = jest.fn()
  const mockFindById = jest.fn()
  return {
    UserDAO: jest.fn().mockImplementation(() => ({
      findByOpenid: mockFindByOpenid,
      createUser: mockCreateUser,
      updateProfile: mockUpdateProfile,
      updateSettings: mockUpdateSettings,
      findById: mockFindById,
    })),
    userDAO: {
      findByOpenid: mockFindByOpenid,
      createUser: mockCreateUser,
      updateProfile: mockUpdateProfile,
      updateSettings: mockUpdateSettings,
      findById: mockFindById,
    },
  }
})

jest.mock('../../utils/storage', () => ({
  getStorage: jest.fn(),
  setStorage: jest.fn(),
  removeStorage: jest.fn(),
}))

describe('AuthService', () => {
  let authService: AuthService

  beforeEach(() => {
    authService = new AuthService()
    ;(global as any).wx = {
      login: jest.fn(() => Promise.resolve({ code: 'test_code' })),
      cloud: {
        callFunction: jest.fn(),
      },
      checkSession: jest.fn((cb: any) => cb()),
      setStorageSync: jest.fn(),
      getStorageSync: jest.fn(() => null),
    }
  })

  describe('login', () => {
    it('should login successfully', async () => {
      ;((global as any).wx.cloud.callFunction as jest.Mock).mockResolvedValue({
        result: { code: 0, data: { openid: 'test_openid', userId: 'u1', isNew: false } },
      })
      const { userDAO } = require('../../dao/user-dao')
      userDAO.findById.mockResolvedValue({
        _id: 'u1', openid: 'test_openid', nickname: 'Test', avatar: '', gender: 0,
        settings: { theme: 'light', currency: 'CNY', offlineMode: false, budgetAlertEnabled: true, budgetAlertThreshold: 80 },
        createTime: new Date(), updateTime: new Date(),
      })
      const result = await authService.login()
      expect(result).toBeTruthy()
    })

    it('should handle login failure', async () => {
      ;((global as any).wx.cloud.callFunction as jest.Mock).mockResolvedValue({
        result: { code: 1001, message: '参数无效' },
      })
      await expect(authService.login()).rejects.toThrow()
    })
  })

  describe('isLoggedIn', () => {
    it('should return false when not logged in', () => {
      expect(authService.isLoggedIn()).toBe(false)
    })
  })

  describe('getCurrentUserId', () => {
    it('should return null when not logged in', () => {
      expect(authService.getCurrentUserId()).toBeNull()
    })
  })

  describe('setCurrentUser / clearCurrentUser', () => {
    it('should set and clear current user', () => {
      const user = {
        _id: 'u1',
        openid: 'o1',
        nickname: 'Test',
        avatar: '',
        gender: 0 as const,
        settings: { theme: 'light' as const, currency: 'CNY', offlineMode: false, budgetAlertEnabled: true, budgetAlertThreshold: 80 },
        createTime: new Date(),
        updateTime: new Date(),
      }
      authService.setCurrentUser(user)
      expect(authService.isLoggedIn()).toBe(true)
      authService.clearCurrentUser()
      expect(authService.isLoggedIn()).toBe(false)
    })
  })
})