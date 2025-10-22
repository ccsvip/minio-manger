// 文件大小格式化
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 B'

  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 获取文件类型分类
export const getFileType = (mimeType, fileName) => {
  if (mimeType.startsWith('image/')) {
    return 'image'
  } else if (mimeType.startsWith('video/')) {
    return 'video'
  } else if (mimeType.startsWith('audio/')) {
    return 'audio'
  } else if (mimeType.includes('pdf')) {
    return 'pdf'
  } else if (mimeType.includes('word') || fileName.endsWith('.doc') || fileName.endsWith('.docx')) {
    return 'word'
  } else if (mimeType.includes('excel') || fileName.endsWith('.xls') || fileName.endsWith('.xlsx')) {
    return 'excel'
  } else if (mimeType.includes('powerpoint') || fileName.endsWith('.ppt') || fileName.endsWith('.pptx')) {
    return 'powerpoint'
  } else if (mimeType.startsWith('text/') || fileName.endsWith('.txt')) {
    return 'text'
  } else if (mimeType.includes('zip') || mimeType.includes('rar') ||
             fileName.endsWith('.zip') || fileName.endsWith('.rar') || fileName.endsWith('.7z')) {
    return 'archive'
  } else {
    return 'other'
  }
}

// 获取文件扩展名
export const getFileExtension = (fileName) => {
  return fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase()
}

// 获取不带扩展名的文件名
export const getFileNameWithoutExtension = (fileName) => {
  const lastDotIndex = fileName.lastIndexOf('.')
  return lastDotIndex > 0 ? fileName.substring(0, lastDotIndex) : fileName
}

// 生成Markdown链接
export const generateMarkdownLink = (file, options = {}) => {
  const { imageAsLink = false } = options || {}
  const fileName = getFileNameWithoutExtension(file.originalName)
  const url = file.url

  switch (file.type) {
    case 'image':
      return imageAsLink ? `[${fileName}](${url})` : `![${fileName}](${url})`

    case 'video':
      return `[🎥 ${fileName}](${url})`

    case 'audio':
      return `[🎵 ${fileName}](${url})`

    case 'pdf':
      return `[📄 ${fileName}](${url})`

    case 'word':
      return `[📝 ${fileName}](${url})`

    case 'excel':
      return `[📊 ${fileName}](${url})`

    case 'powerpoint':
      return `[📈 ${fileName}](${url})`

    case 'text':
      return `[📃 ${fileName}](${url})`

    case 'archive':
      return `[📦 ${fileName}](${url})`

    default:
      return `[📎 ${fileName}](${url})`
  }
}

// 生成纯文本链接
export const generateTextLink = (file) => {
  return `${file.originalName}: ${file.url}`
}

// 批量生成Markdown内容
export const generateMarkdownContent = (files, options = {}) => {
  const {
    includeTitle = true,
    includeFileSize = false,
    groupByType = false,
    title = '文件列表',
    noBullets = false,
    imageAsLink = false
  } = options

  let content = ''

  if (includeTitle) {
    content += `# ${title}\n\n`
  }

  if (groupByType) {
    // 按类型分组
    const groupedFiles = files.reduce((groups, file) => {
      const type = file.type || 'other'
      if (!groups[type]) {
        groups[type] = []
      }
      groups[type].push(file)
      return groups
    }, {})

    Object.entries(groupedFiles).forEach(([type, files]) => {
      content += `## ${getTypeDisplayName(type)}\n\n`
      files.forEach(file => {
        const link = file.markdownLink || generateMarkdownLink(file, { imageAsLink })
        const sizeInfo = includeFileSize ? ` (${formatFileSize(file.size)})` : ''
        content += `${noBullets ? '' : '- '}${link}${sizeInfo}\n`
      })
      content += '\n'
    })
  } else {
    // 不分组，直接列出
    files.forEach(file => {
      const link = file.markdownLink || generateMarkdownLink(file, { imageAsLink })
      const sizeInfo = includeFileSize ? ` (${formatFileSize(file.size)})` : ''
      content += `${noBullets ? '' : '- '}${link}${sizeInfo}\n`
    })
    content += '\n'
  }

  return content
}

// 获取类型显示名称
export const getTypeDisplayName = (type) => {
  const typeNames = {
    image: '图片',
    video: '视频',
    audio: '音频',
    pdf: 'PDF文档',
    word: 'Word文档',
    excel: 'Excel表格',
    powerpoint: 'PowerPoint演示文稿',
    text: '文本文件',
    archive: '压缩文件',
    other: '其他文件'
  }

  return typeNames[type] || typeNames.other
}

// 复制到剪贴板
export const copyToClipboard = async (text) => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return { success: true }
    } else {
      // 降级方案
      const textArea = document.createElement('textarea')
      textArea.value = text
      textArea.style.position = 'fixed'
      textArea.style.left = '-999999px'
      textArea.style.top = '-999999px'
      document.body.appendChild(textArea)
      textArea.focus()
      textArea.select()

      const result = document.execCommand('copy')
      textArea.remove()

      if (result) {
        return { success: true }
      } else {
        return { success: false, message: '复制失败' }
      }
    }
  } catch (error) {
    return { success: false, message: error.message }
  }
}

// 下载文件
export const downloadFile = (content, filename, type = 'text/plain') => {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  URL.revokeObjectURL(url)
}

// 时间格式化
export const formatTime = (timestamp) => {
  const date = new Date(timestamp)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}