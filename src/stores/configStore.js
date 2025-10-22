import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import CryptoJS from 'crypto-js'

const SECRET_KEY = 'minio-link-converter-secret-key'

export const useConfigStore = defineStore('config', () => {
  // 服务器配置
  const servers = ref([
    {
      id: 1,
      name: 'MinIO服务器1',
      endpoint: '',
      bucket: '',
      accessKey: '',
      secretKey: ''
    }
  ])

  // 上传历史
  const uploadHistory = ref([])

  // 当前选中的服务器
  const selectedServerId = ref(1)

  // 计算属性：当前选中的服务器
  const selectedServer = computed(() => {
    return servers.value.find(server => server.id === selectedServerId.value)
  })

  // 加载配置
  const loadConfig = () => {
    try {
      const savedData = localStorage.getItem('minioConfig')
      if (savedData) {
        const decryptedData = decryptData(savedData)
        const parsed = JSON.parse(decryptedData)

        if (parsed.servers) {
          // 仅保留第一个服务器配置
          const list = Array.isArray(parsed.servers) ? parsed.servers.slice(0, 1) : []
          servers.value = list.length > 0 ? list : servers.value
        }
        if (parsed.selectedServerId) {
          // 仅保留一个服务器时，将选中ID重置为第一个
          selectedServerId.value = servers.value[0]?.id || 1
        }
      }
    } catch (error) {
      console.error('加载配置失败:', error)
    }
  }

  // 保存配置
  const saveConfig = () => {
    try {
      const configData = {
        servers: servers.value,
        selectedServerId: selectedServerId.value
      }
      const encryptedData = encryptData(JSON.stringify(configData))
      localStorage.setItem('minioConfig', encryptedData)
    } catch (error) {
      console.error('保存配置失败:', error)
    }
  }

  // 加密数据
  const encryptData = (data) => {
    return CryptoJS.AES.encrypt(data, SECRET_KEY).toString()
  }

  // 解密数据
  const decryptData = (encryptedData) => {
    const bytes = CryptoJS.AES.decrypt(encryptedData, SECRET_KEY)
    return bytes.toString(CryptoJS.enc.Utf8)
  }

  // 更新服务器配置
  const updateServer = (serverId, field, value) => {
    const serverIndex = servers.value.findIndex(s => s.id === serverId)
    if (serverIndex !== -1) {
      servers.value[serverIndex][field] = value
      saveConfig()
    }
  }

  // 选择服务器
  const selectServer = (serverId) => {
    selectedServerId.value = serverId
    saveConfig()
  }

  // 测试连接
  const testConnection = async (server) => {
    try {
      const response = await fetch(`http://localhost:5000/test-connection`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(server),
        mode: 'cors'
      })

      const data = await response.json()
      return {
        success: data.success,
        message: data.message
      }
    } catch (error) {
      return { success: false, message: error.message }
    }
  }

  // 保存上传记录
  const saveUploadRecord = (files) => {
    const record = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      serverId: selectedServerId.value,
      files: files.map(file => ({
        originalName: file.originalName,
        url: file.url,
        type: file.type,
        size: file.size
      }))
    }

    uploadHistory.value.unshift(record)

    // 只保留最近50条记录
    if (uploadHistory.value.length > 50) {
      uploadHistory.value = uploadHistory.value.slice(0, 50)
    }

    try {
      const historyData = encryptData(JSON.stringify(uploadHistory.value))
      localStorage.setItem('minioHistory', historyData)
    } catch (error) {
      console.error('保存历史记录失败:', error)
    }
  }

  // 加载上传历史
  const loadHistory = () => {
    try {
      const savedHistory = localStorage.getItem('minioHistory')
      if (savedHistory) {
        const decryptedHistory = decryptData(savedHistory)
        uploadHistory.value = JSON.parse(decryptedHistory)
      }
    } catch (error) {
      console.error('加载历史记录失败:', error)
    }
  }

  // 清空历史记录
  const clearHistory = () => {
    uploadHistory.value = []
    localStorage.removeItem('minioHistory')
  }

  // 导出配置
  const exportConfig = () => {
    const config = {
      servers: servers.value,
      exportTime: new Date().toISOString()
    }
    return config
  }

  // 导入配置
  const importConfig = (config) => {
    if (config.servers && Array.isArray(config.servers)) {
      servers.value = config.servers
      saveConfig()
      return true
    }
    return false
  }

  return {
    servers,
    uploadHistory,
    selectedServerId,
    selectedServer,
    loadConfig,
    saveConfig,
    updateServer,
    selectServer,
    testConnection,
    saveUploadRecord,
    loadHistory,
    clearHistory,
    exportConfig,
    importConfig
  }
})