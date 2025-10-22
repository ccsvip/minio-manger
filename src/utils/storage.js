// 本地存储工具类
export class LocalStorage {
  // 设置数据
  static set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
      return true
    } catch (error) {
      console.error('设置本地存储失败:', error)
      return false
    }
  }

  // 获取数据
  static get(key, defaultValue = null) {
    try {
      const value = localStorage.getItem(key)
      return value ? JSON.parse(value) : defaultValue
    } catch (error) {
      console.error('获取本地存储失败:', error)
      return defaultValue
    }
  }

  // 删除数据
  static remove(key) {
    try {
      localStorage.removeItem(key)
      return true
    } catch (error) {
      console.error('删除本地存储失败:', error)
      return false
    }
  }

  // 清空所有数据
  static clear() {
    try {
      localStorage.clear()
      return true
    } catch (error) {
      console.error('清空本地存储失败:', error)
      return false
    }
  }

  // 检查键是否存在
  static has(key) {
    return localStorage.getItem(key) !== null
  }

  // 获取所有键名
  static keys() {
    try {
      const keys = []
      for (let i = 0; i < localStorage.length; i++) {
        keys.push(localStorage.key(i))
      }
      return keys
    } catch (error) {
      console.error('获取键名失败:', error)
      return []
    }
  }

  // 获取存储大小（字节）
  static getSize() {
    try {
      let totalSize = 0
      for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          totalSize += localStorage[key].length + key.length
        }
      }
      return totalSize
    } catch (error) {
      console.error('获取存储大小失败:', error)
      return 0
    }
  }

  // 检查是否可用
  static isAvailable() {
    try {
      const test = '__test__'
      localStorage.setItem(test, test)
      localStorage.removeItem(test)
      return true
    } catch (error) {
      return false
    }
  }
}

// 专用存储键名
export const STORAGE_KEYS = {
  CONFIG: 'minio_config',
  HISTORY: 'minio_history',
  SETTINGS: 'minio_settings'
}

// 设置相关操作
export const SettingsStorage = {
  // 保存设置
  saveSettings(settings) {
    return LocalStorage.set(STORAGE_KEYS.SETTINGS, settings)
  },

  // 获取设置
  getSettings(defaultSettings = {}) {
    return LocalStorage.get(STORAGE_KEYS.SETTINGS, defaultSettings)
  },

  // 更新设置
  updateSettings(newSettings) {
    const currentSettings = this.getSettings()
    const updatedSettings = { ...currentSettings, ...newSettings }
    return this.saveSettings(updatedSettings)
  }
}