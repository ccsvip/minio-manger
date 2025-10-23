<template>
  <div class="object-browser">
    <div class="toolbar">
      <el-input v-model="prefix" placeholder="输入前缀(目录)过滤，例如 images/" clearable class="prefix-input"/>
      <el-button type="primary" :loading="loading" @click="load">刷新</el-button>
    </div>
    <el-table :data="objects" height="420" v-loading="loading" size="small">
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
import { ref, onMounted, computed } from 'vue'
import { useConfigStore } from '../stores/configStore'
import { listObjects, getObjectUrl, moveObject, deleteFile } from '../utils/minio'
import { ElMessage, ElMessageBox } from 'element-plus'

const configStore = useConfigStore()
const server = computed(() => configStore.selectedServer)

const prefix = ref('')
const objects = ref([])
const loading = ref(false)
const thumbs = ref({})
const previewVisible = ref(false)
const previewUrl = ref('')
const previewKey = ref('')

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
    await ElMessageBox.confirm(`确定删除对象 "${row.key}" 吗？将移入回收站。`, '删除确认', { type: 'warning' })
    const res = await deleteFile(server.value, row.key)
    if (res.success) {
      ElMessage.success(res.message || '已移入回收站')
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
</script>

<style scoped>
.object-browser { width: 100%; }
.toolbar { display:flex; gap:8px; margin-bottom:10px; }
.prefix-input { max-width: 320px; }
.thumb-cell { display:flex; align-items:center; justify-content:center; }
.thumb { width: 80px; height: 60px; object-fit: cover; border: 1px solid #eee; border-radius: 4px; cursor: zoom-in; }
.thumb.placeholder { width: 80px; height: 60px; border: 1px dashed #ddd; color:#aaa; display:flex; align-items:center; justify-content:center; font-size:12px; }
.image-preview { display:flex; align-items:center; justify-content:center; min-height: 60vh; }
</style>
