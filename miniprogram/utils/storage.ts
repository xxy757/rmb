const STORAGE_PREFIX = 'rmb_'

export function setStorage<T>(key: string, value: T): void {
  try {
    wx.setStorageSync(STORAGE_PREFIX + key, JSON.stringify(value))
  } catch (e) {
    console.error(`存储失败 [${key}]:`, e)
  }
}

export function getStorage<T>(key: string, defaultValue?: T): T | undefined {
  try {
    const raw = wx.getStorageSync(STORAGE_PREFIX + key)
    if (raw === '' || raw === undefined || raw === null) {
      return defaultValue
    }
    return JSON.parse(raw) as T
  } catch (e) {
    console.error(`读取存储失败 [${key}]:`, e)
    return defaultValue
  }
}

export function removeStorage(key: string): void {
  try {
    wx.removeStorageSync(STORAGE_PREFIX + key)
  } catch (e) {
    console.error(`删除存储失败 [${key}]:`, e)
  }
}

export function clearAllStorage(): void {
  try {
    const info = wx.getStorageInfoSync()
    for (const key of info.keys) {
      if (key.startsWith(STORAGE_PREFIX)) {
        wx.removeStorageSync(key)
      }
    }
  } catch (e) {
    console.error('清除存储失败:', e)
  }
}

export function getStorageSize(): number {
  try {
    const info = wx.getStorageInfoSync()
    let size = 0
    for (const key of info.keys) {
      if (key.startsWith(STORAGE_PREFIX)) {
        size++
      }
    }
    return size
  } catch (e) {
    return 0
  }
}
