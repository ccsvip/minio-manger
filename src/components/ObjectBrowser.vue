<template>
  <div class="object-browser">
    <div class="toolbar">
      <el-input v-model="prefix" placeholder="输入前缀(目录)过滤，例如 images/" clearable class="prefix-input"/>
      <el-button type="primary" :loading="loading" @click="load">刷新</el-button>
      <div class="toolbar-right">
        <el-button size="small" @click="selectAll" :disabled="!filteredObjects.length">全选</el-button>
        <el-button size="small" @click="invertSelection" :disabled="!filteredObjects.length">反选</el-button>
        <el-button size="small" @click="clearSelection" :disabled="!selectedCount">清空选择</el-button>
        <el-button size="small" type="danger" @click="batchDelete" :disabled="!selectedCount">批量删除</el-button>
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
      <el-table-column label="缩略图" width="110">
        <template #default="{row}">
          <div class="thumb-cell">
            <img v-if="isImage(row.key) && thumbs[row.key]" :src="thumbs[row.key]" class="thumb" @click="openPreview(row)"/>
            <div v-else class="thumb placeholder">无</div>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="key" label="对象" min-width="280"/>
      <el-table-column prop="size" label="大小" width="100">
        <template #default="{row}">{{ formatSize(row.size) }}</template>
      </el-table-column>
      <el-table-column prop="lastModified" label="更新时间" width="180"/>
      <el-table-column label="操作" width="260">
        <template #default="{row}">
          <el-button size="small" @click="openPreview(row)">预览</el-button>
          <el-button size="small" @click="rename(row)">重命名</el-button>
          <el-button size="small" type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="previewVisible" title="图片预览" width="60%" :append-to-body="true">
      <div class="image-preview">
        <img v-if="previewUrl" :src="previewUrl" :alt="previewKey" style="max-width: 100%; max-height: 70vh;" />
      </div>
    </el-dialog>
  </div>
  </template>

<script setup>
import { ref, onMounted, computed, watch, onBeforeUnmount } from 'vue'
import { useConfigStore } from '../stores/configStore'
import { listObjects, getObjectUrl, moveObject, deleteFile, deleteFiles } from '../utils/minio'
import { ElMessage, ElMessageBox } from 'element-plus'

const configStore = useConfigStore()
const server = computed(() => configStore.selectedServer)

const prefix = ref('')
const objects = ref([])
const RECYCLE_BIN_PREFIX = 'recycle-bin'
const filteredObjects = computed(() => (objects.value || []).filter(o => !o.key?.startsWith(`${RECYCLE_BIN_PREFIX}/`)))
const loading = ref(false)
const thumbs = ref({})
const previewVisible = ref(false)
const previewUrl = ref('')
const previewKey = ref('')
const tableRef = ref(null)
const selectedRows = ref([])
const selectedCount = computed(() => selectedRows.value.length)

const isImage = (key) => {
  const lower = key.toLowerCase()
  return ['.png','.jpg','.jpeg','.gif','.webp','.bmp','.svg'].some(ext => lower.endsWith(ext))
}

const ensureThumb = async (key) => {
  if (!isImage(key)) return
  if (thumbs.value[key]) return
  try {
    const url = await getObjectUrl(server.value, key, { disposition: 'inline', expiresSec: 300 })
    thumbs.value[key] = url
  } catch (e) {
    // 忽略缩略图失败
  }
}

const load = async () => {
  if (!server.value) return
  loading.value = true
  try {
    const res = await listObjects(server.value, { prefix: prefix.value, maxKeys: 200 })
    objects.value = res.objects || []
    // 预取图片缩略图
    const imgKeys = objects.value.map(o => o.key).filter(isImage)
    await Promise.all(imgKeys.map(k => ensureThumb(k)))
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
    await ensureThumb(row.key)
    previewKey.value = row.key
    previewUrl.value = thumbs.value[row.key] || ''
    if (!previewUrl.value) {
      previewUrl.value = await getObjectUrl(server.value, row.key, { disposition: 'inline', expiresSec: 300 })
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

onMounted(load)

// 自动刷新逻辑
const debounce = (fn, delay = 400) => {
  let t
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay) }
}
const scheduleLoad = debounce(() => load())

// 1) 前缀变化时（防抖刷新）
watch(prefix, () => scheduleLoad())

// 2) 服务器配置变化时（endpoint/bucket变化刷新）
watch(() => server.value && `${server.value.endpoint}|${server.value.bucket}`,
  () => scheduleLoad())

// 3) 上传历史变化时（上传成功后自动刷新列表）
configStore.$subscribe((mutation) => {
  if (mutation.events?.key === 'uploadHistory') scheduleLoad()
})

// 4) 页面重新获得焦点时刷新
const onFocus = () => scheduleLoad()
window.addEventListener('focus', onFocus)
onBeforeUnmount(() => window.removeEventListener('focus', onFocus))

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
</script>

<style scoped>
.object-browser { width: 100%; }
.toolbar { display:flex; gap:8px; margin-bottom:10px; align-items:center; flex-wrap: wrap; }
.prefix-input { max-width: 320px; }
.toolbar-right { display:flex; gap:8px; margin-left:auto; flex-wrap: wrap; }
.thumb-cell { display:flex; align-items:center; justify-content:center; }
.thumb { width: 80px; height: 60px; object-fit: cover; border: 1px solid #eee; border-radius: 4px; cursor: zoom-in; }
.thumb.placeholder { width: 80px; height: 60px; border: 1px dashed #ddd; color:#aaa; display:flex; align-items:center; justify-content:center; font-size:12px; }
.image-preview { display:flex; align-items:center; justify-content:center; min-height: 60vh; }
</style>
