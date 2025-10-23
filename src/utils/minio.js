// MinIO API配置
const API_BASE_URL = 'http://localhost:5000'

// 测试MinIO连接
export const testMinioConnection = async (serverConfig) => {
  try {
    const response = await fetch(`${API_BASE_URL}/test-connection`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        endpoint: serverConfig.endpoint,
        accessKey: serverConfig.accessKey,
        secretKey: serverConfig.secretKey
      }),
      mode: 'cors'
    })

    const data = await response.json()

    if (data.success) {
      return {
        success: true,
        message: data.message
      }
    } else {
      return {
        success: false,
        message: data.message
      }
    }
  } catch (error) {
    return {
      success: false,
      message: `连接失败: ${error.message}`
    }
  }
}

// 生成唯一的对象名称
const generateObjectName = (originalName) => {
  const timestamp = Date.now()
  const randomString = Math.random().toString(36).substring(2, 8)
  const extension = originalName.substring(originalName.lastIndexOf('.'))
  return `${timestamp}_${randomString}${extension}`
}

// 生成公开访问URL
const generatePublicUrl = (serverConfig, objectName) => {
  const baseUrl = serverConfig.endpoint.replace(/\/$/, '')
  return `${baseUrl}/${serverConfig.bucket}/${objectName}`
}

// 上传文件到MinIO（真实实现）
export const uploadFileToMinio = async (file, serverConfig, onProgress) => {
  try {
    const objectName = generateObjectName(file.name)
    const publicUrl = generatePublicUrl(serverConfig, objectName)

    // 1. 从后端获取预签名URL
    console.log('正在获取预签名URL...')
    const presignedResponse = await fetch(`${API_BASE_URL}/presigned-url`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bucket: serverConfig.bucket,
        objectName,
        endpoint: serverConfig.endpoint,
        accessKey: serverConfig.accessKey,
        secretKey: serverConfig.secretKey
      }),
      mode: 'cors'
    })

    if (!presignedResponse.ok) {
      const errorData = await presignedResponse.json()
      throw new Error(`获取预签名URL失败: ${errorData.message || presignedResponse.statusText}`)
    }

    const presignedData = await presignedResponse.json()
    if (!presignedData.success) {
      throw new Error(`获取预签名URL失败: ${presignedData.message}`)
    }

    const presignedUrl = presignedData.url
    console.log('预签名URL获取成功:', presignedUrl.substring(0, 100) + '...')

    // 2. 使用预签名URL上传文件
    console.log('开始上传文件...')

    // 创建XMLHttpRequest以支持进度回调
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()

      // 监听上传进度
      if (onProgress) {
        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            const percentage = Math.round((event.loaded / event.total) * 100)
            onProgress({ percentage, loaded: event.loaded, total: event.total })
          }
        })
      }

      // 监听完成事件
      xhr.addEventListener('load', async () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          console.log('文件上传成功!')

          // 获取ETag
          const etag = xhr.getResponseHeader('ETag')?.replace(/"/g, '') || 'unknown'

          // 尝试写入原始文件名到对象元数据，便于后续Markdown名称使用
          try {
            await updateObjectMeta(serverConfig, objectName, {
              contentType: file.type || 'application/octet-stream',
              // 这里使用用户元数据键：original-name（无需包含 x-amz-meta 前缀）
              userMetadata: { 'original-name': file.name }
            })
          } catch (e) {
            console.warn('更新对象元数据失败（忽略）:', e?.message || e)
          }

          resolve({
            success: true,
            objectName,
            url: publicUrl,
            etag
          })
        } else {
          console.error('上传失败，状态码:', xhr.status, xhr.statusText)
          reject(new Error(`上传失败: HTTP ${xhr.status} ${xhr.statusText}`))
        }
      })

      // 监听错误事件
      xhr.addEventListener('error', () => {
        console.error('上传过程中发生网络错误')
        reject(new Error('上传过程中发生网络错误'))
      })

      // 监听超时事件
      xhr.addEventListener('timeout', () => {
        console.error('上传超时')
        reject(new Error('上传超时'))
      })

      // 设置超时时间（30秒）
      xhr.timeout = 30000

      // 开始上传
      try {
        xhr.open('PUT', presignedUrl, true)

        // 只设置Content-Type头部，让浏览器自动处理其他头部
        xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream')

        xhr.send(file)
      } catch (error) {
        console.error('发送请求失败:', error)
        reject(new Error(`发送请求失败: ${error.message}`))
      }
    })

  } catch (error) {
    console.error('文件上传失败:', error)
    return {
      success: false,
      message: error.message
    }
  }
}

// 批量上传文件
export const uploadMultipleFiles = async (files, serverConfig, onFileProgress, onOverallProgress) => {
  const results = []
  let completedCount = 0

  console.log(`开始批量上传 ${files.length} 个文件...`)

  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    console.log(`正在上传第 ${i + 1}/${files.length} 个文件: ${file.name}`)

    try {
      const result = await uploadFileToMinio(file, serverConfig, (progress) => {
        if (onFileProgress) {
          onFileProgress(i, progress)
        }
      })

      if (result.success) {
        results.push({
          originalName: file.name,
          objectName: result.objectName,
          url: result.url,
          type: file.type,
          size: file.size,
          etag: result.etag
        })
        console.log(`✅ ${file.name} 上传成功`)
      } else {
        results.push({
          originalName: file.name,
          error: result.message,
          type: file.type,
          size: file.size
        })
        console.log(`❌ ${file.name} 上传失败: ${result.message}`)
      }
    } catch (error) {
      results.push({
        originalName: file.name,
        error: error.message,
        type: file.type,
        size: file.size
      })
      console.log(`❌ ${file.name} 上传异常: ${error.message}`)
    }

    completedCount++
    if (onOverallProgress) {
      onOverallProgress(completedCount, files.length)
    }
  }

  console.log(`批量上传完成，成功: ${results.filter(r => !r.error).length}，失败: ${results.filter(r => r.error).length}`)
  return results
}

// 获取文件信息
export const getFileInfo = async (serverConfig, objectName) => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/check-object/${encodeURIComponent(serverConfig.bucket)}/${encodeURIComponent(objectName)}`,
      {
        method: 'GET',
        mode: 'cors'
      }
    )

    const data = await response.json()

    if (data.success) {
      if (data.exists) {
        return {
          success: true,
          size: data.size,
          lastModified: data.lastModified,
          etag: data.etag
        }
      } else {
        return {
          success: false,
          message: '文件不存在'
        }
      }
    } else {
      return {
        success: false,
        message: data.message
      }
    }
  } catch (error) {
    return {
      success: false,
      message: error.message
    }
  }
}

// 删除文件
export const deleteFile = async (serverConfig, objectName) => {
  try {
    const resp = await fetch(
      `${API_BASE_URL}/objects/${encodeURIComponent(serverConfig.bucket)}?permanent=true`,
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keys: [{ key: objectName }],
          endpoint: serverConfig.endpoint,
          accessKey: serverConfig.accessKey,
          secretKey: serverConfig.secretKey
        }),
        mode: 'cors'
      }
    )
    const data = await resp.json()
    if (!resp.ok || data.success === false) {
      throw new Error(data.message || '删除失败')
    }
    const hasError = (data.errors || []).length > 0
    return { success: !hasError, message: hasError ? '部分删除失败' : '文件已删除' }
  } catch (error) {
    return { success: false, message: error.message }
  }
}

// 批量删除（永久删除）
export const deleteFiles = async (serverConfig, objectNames = []) => {
  if (!objectNames.length) return { success: true, deleted: [], errors: [] }
  const resp = await fetch(
    `${API_BASE_URL}/objects/${encodeURIComponent(serverConfig.bucket)}?permanent=true`,
    {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        keys: objectNames.map(k => ({ key: k })),
        endpoint: serverConfig.endpoint,
        accessKey: serverConfig.accessKey,
        secretKey: serverConfig.secretKey
      }),
      mode: 'cors'
    }
  )
  const data = await resp.json()
  if (!resp.ok || data.success === false) {
    throw new Error(data.message || '批量删除失败')
  }
  return data
}

// 列举对象
export const listObjects = async (serverConfig, { prefix = '', maxKeys = 100, recursive = true, startAfter = null } = {}) => {
  const resp = await fetch(`${API_BASE_URL}/objects/${encodeURIComponent(serverConfig.bucket)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prefix,
      maxKeys,
      recursive,
      startAfter,
      endpoint: serverConfig.endpoint,
      accessKey: serverConfig.accessKey,
      secretKey: serverConfig.secretKey
    }),
    mode: 'cors'
  })
  const data = await resp.json()
  if (!resp.ok || data.success === false) throw new Error(data.message || '列举对象失败')
  return data
}

// 获取对象读取URL
export const getObjectUrl = async (serverConfig, key, { disposition = 'inline', expiresSec = 300, versionId = null } = {}) => {
  const resp = await fetch(`${API_BASE_URL}/objects/${encodeURIComponent(serverConfig.bucket)}/url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key, disposition, expires: expiresSec, versionId, endpoint: serverConfig.endpoint, accessKey: serverConfig.accessKey, secretKey: serverConfig.secretKey }),
    mode: 'cors'
  })
  const data = await resp.json()
  if (!resp.ok || data.success === false) throw new Error(data.message || '获取URL失败')
  return data.url
}

// 获取对象元数据
export const getObjectMeta = async (serverConfig, key, { versionId = null } = {}) => {
  const resp = await fetch(`${API_BASE_URL}/objects/${encodeURIComponent(serverConfig.bucket)}/meta`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key, versionId, endpoint: serverConfig.endpoint, accessKey: serverConfig.accessKey, secretKey: serverConfig.secretKey }),
    mode: 'cors'
  })
  const data = await resp.json()
  if (!resp.ok || data.success === false) throw new Error(data.message || '获取元数据失败')
  return data.meta
}

// 移动/重命名
export const moveObject = async (serverConfig, srcKey, dstKey, { versionId = null } = {}) => {
  const resp = await fetch(`${API_BASE_URL}/objects/${encodeURIComponent(serverConfig.bucket)}/move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ srcKey, dstKey, versionId, endpoint: serverConfig.endpoint, accessKey: serverConfig.accessKey, secretKey: serverConfig.secretKey }),
    mode: 'cors'
  })
  const data = await resp.json()
  if (!resp.ok || data.success === false) throw new Error(data.message || '移动失败')
  return data
}

// 更新元数据
export const updateObjectMeta = async (serverConfig, key, { contentType = null, userMetadata = {} } = {}) => {
  const resp = await fetch(`${API_BASE_URL}/objects/${encodeURIComponent(serverConfig.bucket)}/meta`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key, contentType, userMetadata, endpoint: serverConfig.endpoint, accessKey: serverConfig.accessKey, secretKey: serverConfig.secretKey }),
    mode: 'cors'
  })
  const data = await resp.json()
  if (!resp.ok || data.success === false) throw new Error(data.message || '更新元数据失败')
  return data
}

// 列举版本
export const listVersions = async (serverConfig, { prefix = '', maxKeys = 100 } = {}) => {
  const resp = await fetch(`${API_BASE_URL}/objects/${encodeURIComponent(serverConfig.bucket)}/versions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefix, maxKeys, endpoint: serverConfig.endpoint, accessKey: serverConfig.accessKey, secretKey: serverConfig.secretKey }),
    mode: 'cors'
  })
  const data = await resp.json()
  if (!resp.ok || data.success === false) throw new Error(data.message || '列举版本失败')
  return data
}

// 回收站：列表
export const listRecycle = async (serverConfig, { prefix = '', maxKeys = 100 } = {}) => {
  const resp = await fetch(`${API_BASE_URL}/recycle/${encodeURIComponent(serverConfig.bucket)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefix, maxKeys, endpoint: serverConfig.endpoint, accessKey: serverConfig.accessKey, secretKey: serverConfig.secretKey }),
    mode: 'cors'
  })
  const data = await resp.json()
  if (!resp.ok || data.success === false) throw new Error(data.message || '获取回收站失败')
  return data
}

// 回收站：恢复
export const restoreFromRecycle = async (serverConfig, recycleKey, targetKey = null) => {
  const resp = await fetch(`${API_BASE_URL}/recycle/${encodeURIComponent(serverConfig.bucket)}/restore`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recycleKey, targetKey, endpoint: serverConfig.endpoint, accessKey: serverConfig.accessKey, secretKey: serverConfig.secretKey }),
    mode: 'cors'
  })
  const data = await resp.json()
  if (!resp.ok || data.success === false) throw new Error(data.message || '恢复失败')
  return data
}

// 回收站：永久删除
export const purgeRecycle = async (serverConfig, keys) => {
  const resp = await fetch(`${API_BASE_URL}/recycle/${encodeURIComponent(serverConfig.bucket)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keys, endpoint: serverConfig.endpoint, accessKey: serverConfig.accessKey, secretKey: serverConfig.secretKey }),
    mode: 'cors'
  })
  const data = await resp.json()
  if (!resp.ok || data.success === false) throw new Error(data.message || '永久删除失败')
  return data
}

// 验证后端服务是否可用
export const checkBackendService = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      mode: 'cors'
    })

    const data = await response.json()
    return data.status === 'ok'
  } catch (error) {
    console.error('后端服务不可用:', error)
    return false
  }
}