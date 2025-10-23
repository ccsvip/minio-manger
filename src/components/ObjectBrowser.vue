<template>
  <div class="object-browser">
    <div class="toolbar">
      <el-input v-model="searchTerm" placeholder="搜索文件名（模糊匹配）" clearable class="search-input"/>
      <el-button type="primary" :loading="loading" @click="load">刷新</el-button>
      <div class="toolbar-right">
        <el-button size="small" @click="selectAll" :disabled="!filteredObjects.length">全选</el-button>
        <el-button size="small" @click="invertSelection" :disabled="!filteredObjects.length">反选</el-button>
        <el-button size="small" @click="clearSelection" :disabled="!selectedCount">清空选择</el-button>
        <el-button size="small" type="danger" @click="batchDelete" :disabled="!selectedCount">批量删除</el-button>
        <el-button size="small" type="primary" @click="openMarkdown" :disabled="!selectedCount">生成Markdown</el-button>
      </div>
    </div>
    <el-table
      ref="tableRef"
      :data="filteredObjects"
      row-key="key"
      reserve-selection
      height="420"
      v-loading="loading"
      size="small"
      @selection-change="onSelectionChange"
    >
      <el-table-column type="selection" width="48" />
      <el-table-column label="缩略图" width="240">
        <template #default="{row}">
          <div class="thumb-cell">
            <img v-if="thumbs[row.key]" :src="thumbs[row.key]" class="thumb" @click="openPreview(row)"/>
            <div v-else-if="isVideo(row.key)" class="thumb placeholder video-placeholder">
              <el-icon class="video-icon"><VideoPlay /></el-icon>
            </div>
            <div v-else class="thumb placeholder">无</div>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="对象" min-width="280">
        <template #default="{row}">
          <span>{{ displayName(row.key) }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="size" label="大小" width="100">
        <template #default="{row}">{{ formatSize(row.size) }}</template>
      </el-table-column>
      <el-table-column label="更新时间" width="260">
        <template #default="{row}">{{ formatBeijing(row.lastModified) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="260">
        <template #default="{row}">
          <el-button size="small" @click="openPreview(row)">预览</el-button>
          <el-button size="small" @click="rename(row)">重命名</el-button>
          <el-button size="small" type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="previewVisible" :title="isVideoPreview ? '视频预览' : '图片预览'" width="60%" :append-to-body="true">
      <div class="media-preview">
        <img v-if="!isVideoPreview && previewUrl" :src="previewUrl" :alt="previewKey" style="max-width: 100%; max-height: 70vh;" />
        <video v-else-if="isVideoPreview && previewUrl" controls style="max-width: 100%; max-height: 70vh;">
          <source :src="previewUrl" />
          您的浏览器不支持视频播放
        </video>
      </div>
    </el-dialog>

    <el-dialog v-model="mdVisible" title="Markdown 预览" width="60%" :append-to-body="true">
      <div class="md-preview">
        <el-input type="textarea" :rows="10" v-model="mdText" readonly />
        <div style="margin-top:10px; display:flex; gap:8px; justify-content:flex-end;">
          <el-button @click="copyMd">复制</el-button>
          <el-button type="primary" @click="mdVisible=false">关闭</el-button>
        </div>
      </div>
    </el-dialog>
  </div>
  </template>

<script setup>
import { ref, onMounted, computed, watch, onBeforeUnmount } from 'vue'
import { useConfigStore } from '../stores/configStore'
import { listObjects, getObjectUrl, moveObject, deleteFile, deleteFiles, getObjectMeta } from '../utils/minio'
import { copyToClipboard } from '../utils/format'
import { ElMessage, ElMessageBox } from 'element-plus'
import { VideoPlay } from '@element-plus/icons-vue'

const configStore = useConfigStore()
const server = computed(() => configStore.selectedServer)

const searchTerm = ref('')
const objects = ref([])
const RECYCLE_BIN_PREFIX = 'recycle-bin'
const filteredObjects = computed(() => {
  const base = (objects.value || []).filter(o => !o.key?.startsWith(`${RECYCLE_BIN_PREFIX}/`))
  const q = (searchTerm.value || '').trim().toLowerCase()
  if (!q) return base
  return base.filter(o => {
    const name = (displayName(o.key) || '').toLowerCase()
    return name.includes(q) || String(o.key).toLowerCase().includes(q)
  })
})
const loading = ref(false)
const thumbs = ref({})
const previewVisible = ref(false)
const previewUrl = ref('')
const previewKey = ref('')
const isVideoPreview = ref(false)
const tableRef = ref(null)
const selectedRows = ref([])
const selectedCount = computed(() => selectedRows.value.length)
const mdVisible = ref(false)
const mdText = ref('')
const metaCache = ref({}) // key -> { originalName }

const extractKeyFromUrl = (url, bucketName) => {
  try {
    const u = new URL(url)
    const parts = u.pathname.split('/')
    const i = parts.findIndex(p => p === bucketName)
    if (i !== -1 && i < parts.length - 1) {
      return parts.slice(i + 1).join('/').replace(/^\//, '')
    }
  } catch {}
  return null
}

const historyNameMap = computed(() => {
  const map = {}
  const s = server.value
  if (!s) return map
  const hist = configStore.uploadHistory || []
  hist.forEach(rec => {
    ;(rec.files || []).forEach(f => {
      const k = extractKeyFromUrl(f.url, s.bucket)
      if (k) map[k] = f.originalName || ''
    })
  })
  return map
})

const isImage = (key) => {
  const lower = key.toLowerCase()
  return ['.png','.jpg','.jpeg','.gif','.webp','.bmp','.svg'].some(ext => lower.endsWith(ext))
}

const isVideo = (key) => {
  const lower = key.toLowerCase()
  return ['.mp4','.webm','.ogg','.mov','.mkv','.flv','.avi','.wmv','.m3u8'].some(ext => lower.endsWith(ext))
}

const extractVideoThumbnail = async (videoUrl) => {
  return new Promise((resolve) => {
    const video = document.createElement('video')
    video.crossOrigin = 'anonymous'
    video.preload = 'metadata'
    video.src = videoUrl
    
    let resolved = false
    const cleanup = () => {
      video.removeEventListener('loadedmetadata', onLoadedMetadata)
      video.removeEventListener('seeked', onSeeked)
      video.removeEventListener('error', onError)
    }
    
    const onError = () => {
      if (!resolved) {
        resolved = true
        cleanup()
        resolve(null)
      }
    }
    
    const onLoadedMetadata = () => {
      try {
        // 获取视频总时长，在25%处截图（避免黑帧和过度压缩）
        const seekTime = Math.max(0.5, video.duration * 0.25)
        video.currentTime = seekTime
      } catch (e) {
        if (!resolved) {
          resolved = true
          cleanup()
          resolve(null)
        }
      }
    }
    
    const onSeeked = () => {
      if (resolved) return
      try {
        const canvas = document.createElement('canvas')
        canvas.width = video.videoWidth || 200
        canvas.height = video.videoHeight || 120
        const ctx = canvas.getContext('2d')
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8)
        if (!resolved) {
          resolved = true
          cleanup()
          resolve(dataUrl)
        }
      } catch (e) {
        if (!resolved) {
          resolved = true
          cleanup()
          resolve(null)
        }
      }
    }
    
    video.addEventListener('loadedmetadata', onLoadedMetadata)
    video.addEventListener('seeked', onSeeked)
    video.addEventListener('error', onError)
    
    setTimeout(() => {
      if (!resolved) {
        resolved = true
        cleanup()
        resolve(null)
      }
    }, 15000)
  })
}

const ensureThumb = async (key) => {
  if (thumbs.value[key]) return
  
  try {
    const url = await getObjectUrl(server.value, key, { disposition: 'inline', expiresSec: 300 })
    
    if (isVideo(key)) {
      const thumb = await extractVideoThumbnail(url)
      if (thumb) {
        thumbs.value[key] = thumb
      }
    } else if (isImage(key)) {
      thumbs.value[key] = url
    }
  } catch (e) {
    // 忽略缩略图失败
  }
}

const ensureMeta = async (key) => {
  if (metaCache.value[key]) return metaCache.value[key]
  try {
    const meta = await getObjectMeta(server.value, key)
    const m = (meta && meta.userMetadata) || {}
    // 兼容多种写法与前缀，优先匹配 original-name
    let orig = ''
    if (m) {
      for (const [k, v] of Object.entries(m)) {
        const lk = String(k).toLowerCase()
        if (lk.endsWith('original-name') || lk.endsWith('original_name') || lk.endsWith('originalname')) { orig = v; break }
        if (!orig && lk.includes('original') && typeof v === 'string') { orig = v }
      }
      // 直接查常见键
      orig = orig || m['x-amz-meta-original-name'] || m['original-name'] || m['original_name'] || ''
    }
    metaCache.value[key] = { originalName: orig }
  } catch (e) {
    // 获取失败时不覆盖已有值，避免名称回退
    return metaCache.value[key] || null
  }
  return metaCache.value[key]
}

const load = async () => {
  if (!server.value) return
  loading.value = true
  try {
    const res = await listObjects(server.value, { prefix: '', maxKeys: 200 })
    objects.value = res.objects || []
    // 预取图片和视频缩略图（视频缩略图会异步生成）
    const mediaKeys = objects.value.map(o => o.key).filter(k => isImage(k) || isVideo(k))
    await Promise.all(mediaKeys.map(k => ensureThumb(k)))
    // 不再预取元数据，避免额外请求与服务端压力；显示名优先用历史或key
    // 清空已选，避免脏选择
    clearSelection()
  } catch (e) {
    ElMessage.error('加载对象失败: ' + e.message)
  } finally {
    loading.value = false
  }
}

const openPreview = async (row) => {
  try {
    previewKey.value = row.key
    isVideoPreview.value = isVideo(row.key)
    
    if (isVideoPreview.value) {
      // 视频直接获取URL
      previewUrl.value = await getObjectUrl(server.value, row.key, { disposition: 'inline', expiresSec: 300 })
    } else if (isImage(row.key)) {
      // 图片优先使用缓存缩略图
      await ensureThumb(row.key)
      previewUrl.value = thumbs.value[row.key] || ''
      if (!previewUrl.value) {
        previewUrl.value = await getObjectUrl(server.value, row.key, { disposition: 'inline', expiresSec: 300 })
      }
    } else {
      // 其他类型无法预览
      ElMessage.warning('不支持此文件类型的预览')
      return
    }
    previewVisible.value = true
  } catch (e) {
    ElMessage.error('获取预览URL失败: ' + e.message)
  }
}

const rename = async (row) => {
  try {
    const { value } = await ElMessageBox.prompt('输入新的对象路径', '重命名/移动', {
      inputValue: row.key,
      confirmButtonText: '确定',
      cancelButtonText: '取消'
    })
    if (!value || value === row.key) return
    await moveObject(server.value, row.key, value)
    ElMessage.success('移动成功')
    load()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error('移动失败: ' + (e.message || e))
  }
}

const remove = async (row) => {
  try {
    await ElMessageBox.confirm(`确定删除对象 "${row.key}" 吗？此操作不可恢复。`, '删除确认', { type: 'warning' })
    const res = await deleteFile(server.value, row.key)
    if (res.success) {
      ElMessage.success(res.message || '已删除')
      load()
    } else {
      ElMessage.error('删除失败: ' + res.message)
    }
  } catch (e) {
    if (e !== 'cancel') ElMessage.error('删除失败: ' + (e.message || e))
  }
}

const formatSize = (n) => {
  if (!n && n !== 0) return '-'
  const KB = 1024, MB = KB*1024, GB = MB*1024
  if (n >= GB) return (n/GB).toFixed(2) + ' GB'
  if (n >= MB) return (n/MB).toFixed(2) + ' MB'
  if (n >= KB) return (n/KB).toFixed(2) + ' KB'
  return n + ' B'
}

const formatBeijing = (ts) => {
  if (!ts) return '-'
  const d0 = new Date(ts)
  if (isNaN(d0.getTime())) return '-'
  const msUTC = d0.getTime() + d0.getTimezoneOffset() * 60000
  const msBJ = msUTC + 8 * 3600000
  const d = new Date(msBJ)
  const pad = (n) => String(n).padStart(2, '0')
  const Y = d.getUTCFullYear()
  const M = pad(d.getUTCMonth() + 1)
  const D = pad(d.getUTCDate())
  const h = pad(d.getUTCHours())
  const m = pad(d.getUTCMinutes())
  const s = pad(d.getUTCSeconds())
  return `${Y}-${M}-${D} ${h}:${m}:${s}`
}

onMounted(load)

// 自动刷新逻辑
const debounce = (fn, delay = 400) => {
  let t
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay) }
}
const scheduleLoad = debounce(() => load())

// 模糊搜索为前端过滤，不触发后端刷新

// 2) 服务器配置变化时（endpoint/bucket变化刷新）
watch(() => server.value && `${server.value.endpoint}|${server.value.bucket}`,
  () => scheduleLoad())

// 3/4) 去除空闲状态自动刷新，仅保留上传触发刷新

// 5) 外部事件触发刷新（上传成功后主动广播）
const onExternalRefresh = () => scheduleLoad()
window.addEventListener('object-browser-refresh', onExternalRefresh)
onBeforeUnmount(() => window.removeEventListener('object-browser-refresh', onExternalRefresh))

// 选择与批量操作
const onSelectionChange = (rows) => { selectedRows.value = rows || [] }
const clearSelection = () => { tableRef.value && tableRef.value.clearSelection() }
const selectAll = () => {
  if (!tableRef.value) return
  clearSelection()
  filteredObjects.value.forEach(r => tableRef.value.toggleRowSelection(r, true))
}
const invertSelection = () => {
  if (!tableRef.value) return
  const set = new Set((selectedRows.value || []).map(r => r.key))
  filteredObjects.value.forEach(r => tableRef.value.toggleRowSelection(r, !set.has(r.key)))
}
const batchDelete = async () => {
  if (!selectedRows.value.length) return
  try {
    await ElMessageBox.confirm(`确认删除选中的 ${selectedRows.value.length} 个对象？此操作不可恢复。`, '批量删除', { type: 'warning' })
    const keys = selectedRows.value.map(r => r.key)
    const res = await deleteFiles(server.value, keys)
    if ((res.errors || []).length) {
      ElMessage.warning(`部分失败：成功 ${res.deleted?.length || 0}，失败 ${res.errors.length}`)
    } else {
      ElMessage.success(`已删除 ${keys.length} 个对象`)
    }
    await load()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error('批量删除失败: ' + (e.message || e))
  }
}

// Markdown 生成
const buildDirectUrl = (key) => {
  const s = server.value
  if (!s) return ''
  const base = (s.endpoint || '').replace(/\/$/, '')
  const path = [s.bucket, ...key.split('/')].map(encodeURIComponent).join('/')
  return `${base}/${path}`
}
const nameFromKey = (key) => {
  const file = (key || '').split('/').pop() || ''
  const idx = file.lastIndexOf('.')
  return idx > 0 ? file.slice(0, idx) : file
}
const displayName = (key) => {
  const hist = historyNameMap.value[key]
  if (hist && typeof hist === 'string' && hist.trim()) return hist.replace(/\.[^/.]+$/, '')
  const cached = metaCache.value[key]
  if (cached && cached.originalName) return cached.originalName.replace(/\.[^/.]+$/, '')
  return nameFromKey(key)
}
const openMarkdown = async () => {
  const rows = selectedRows.value || []
  // 并发获取元数据
  await Promise.all(rows.map(r => ensureMeta(r.key)))
  const lines = rows.map(r => {
    const url = buildDirectUrl(r.key)
    const cached = metaCache.value[r.key]
    const hist = historyNameMap.value[r.key]
    const baseName = hist && typeof hist === 'string' && hist.trim() ? hist : ((cached && cached.originalName) || '')
    const title = (baseName || nameFromKey(r.key)).replace(/\.[^/.]+$/, '')
    return isImage(r.key) ? `![${title}](${url})` : `[${title}](${url})`
  })
  mdText.value = lines.join('\n')
  mdVisible.value = true
}
const copyMd = async () => {
  const res = await copyToClipboard(mdText.value || '')
  if (res.success) ElMessage.success('已复制')
  else ElMessage.error(res.message || '复制失败')
}
</script>

<style scoped>
.object-browser { width: 100%; }
.toolbar { display:flex; gap:8px; margin-bottom:10px; align-items:center; flex-wrap: wrap; }
.search-input { max-width: 320px; }
.toolbar-right { display:flex; gap:8px; margin-left:auto; flex-wrap: wrap; }
.thumb-cell { width: 200px; height: 120px; display:flex; align-items:center; justify-content:center; background: #fff; border: 1px solid #eee; border-radius: 4px; }
.thumb { max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; cursor: zoom-in; display:block; }
.thumb.placeholder { width: 100%; height: 100%; border: 0; color:#aaa; display:flex; align-items:center; justify-content:center; font-size:12px; background: transparent; }
.thumb.placeholder.video-placeholder { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #fff; }
.video-icon { font-size: 32px; }
.media-preview { display:flex; align-items:center; justify-content:center; min-height: 60vh; background: #f5f5f5; }
.media-preview img, .media-preview video { max-width: 100%; max-height: 70vh; }
</style>
