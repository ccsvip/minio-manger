<template>
  <div class="upload-list">
    <div v-if="fileList.length === 0" class="empty">
      <el-empty description="暂无待上传文件" />
    </div>
    <div v-else>
      <div
        v-for="file in displayedFiles"
        :key="file.uid"
        class="file-item"
        :class="{ 'uploading': file.status === 'uploading', 'success': file.status === 'success', 'error': file.status === 'error' }"
      >
        <div class="file-info">
          <div class="file-name">
            <el-icon>
              <Document v-if="!file.type.startsWith('image/')" />
              <Picture v-else />
            </el-icon>
            <span>{{ file.name }}</span>
          </div>
          <div class="file-details">
            <span class="file-size">{{ formatFileSize(file.size) }}</span>
            <span class="file-type">{{ file.type || '未知类型' }}</span>
          </div>
        </div>

        <div v-if="file.status === 'uploading'" class="upload-progress">
          <el-progress :percentage="file.percentage || 0" :status="file.status === 'error' ? 'exception' : undefined" />
        </div>

        <div class="file-status">
          <el-icon v-if="file.status === 'success'" class="success-icon"><Check /></el-icon>
          <el-icon v-else-if="file.status === 'error'" class="error-icon"><Close /></el-icon>
          <el-icon v-else-if="file.status === 'uploading'" class="uploading-icon"><Loading /></el-icon>
          <span class="status-text">{{ getStatusText(file) }}</span>
          <el-button v-if="file.status !== 'uploading'" type="text" size="small" @click="removeFile(file)" class="remove-btn">删除</el-button>
        </div>
      </div>

      <div v-if="fileList.length > maxVisible && !showAll" class="more-tip">
        还有 {{ fileList.length - maxVisible }} 个文件未显示
        <el-button link type="primary" @click="showAll = true">展开全部</el-button>
      </div>
      <div v-else-if="fileList.length > maxVisible && showAll" class="more-tip">
        <el-button link type="primary" @click="showAll = false">收起</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useUploadStore } from '../stores/uploadStore'
import { formatFileSize } from '../utils/format'
import { Document, Picture, Check, Close, Loading } from '@element-plus/icons-vue'

const uploadStore = useUploadStore()
const fileList = computed(() => uploadStore.pendingFiles)
const maxVisible = 3
const showAll = ref(false)
const displayedFiles = computed(() => showAll.value ? fileList.value : fileList.value.slice(0, maxVisible))

const removeFile = (file) => uploadStore.removeByUid(file.uid)

const getStatusText = (file) => {
  switch (file.status) {
    case 'ready': return '等待上传'
    case 'uploading': return '上传中...'
    case 'success': return '上传成功'
    case 'error': return file.errorMessage || '上传失败'
    default: return '未知状态'
  }
}
</script>

<style scoped>
.upload-list { width: 100%; }
.file-item { border: 1px solid #ebeef5; border-radius: 4px; padding: 12px; margin-bottom: 10px; transition: all 0.3s; }
.file-item.uploading { border-color: #e6a23c; background-color: #fdf6ec; }
.file-item.success { border-color: #67c23a; background-color: #f0f9ff; }
.file-item.error { border-color: #f56c6c; background-color: #fef0f0; }
.file-info { display:flex; justify-content: space-between; align-items:center; margin-bottom: 8px; }
.file-name { display:flex; align-items:center; gap:8px; font-weight: 500; }
.file-details { display:flex; gap:15px; font-size:12px; color:#666; }
.upload-progress { margin: 10px 0; }
.file-status { display:flex; align-items:center; gap:8px; font-size:12px; }
.success-icon { color:#67c23a; }
.error-icon { color:#f56c6c; }
.uploading-icon { color:#e6a23c; animation: rotate 1s linear infinite; }
@keyframes rotate { from { transform: rotate(0deg);} to { transform: rotate(360deg);} }
.status-text { flex: 1; }
.remove-btn { color:#f56c6c; padding:0 8px; }
.more-tip { color:#666; font-size: 12px; margin-top: 6px; }
</style>
