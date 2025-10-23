<template>
  <div class="file-upload">
    <!-- 拖拽上传区域 -->
    <el-upload
      ref="uploadRef"
      :drag="true"
      :multiple="true"
      :show-file-list="false"
      :auto-upload="false"
      :on-change="handleFileChange"
      :before-upload="beforeUpload"
      accept="*"
      class="upload-area"
    >
      <div class="upload-content">
        <el-icon class="upload-icon">
          <UploadFilled />
        </el-icon>
        <div class="upload-text">
          <p>将文件拖拽到此处，或<em>点击选择文件</em></p>
          <p class="upload-hint">支持多文件上传，支持所有文件类型</p>
        </div>
      </div>
    </el-upload>

    <!-- 文件列表（可隐藏，移动到右侧卡片展示） -->
    <div v-if="showList && fileList.length > 0" class="file-list">
      <h4>待上传文件列表</h4>

      <div
        v-for="(file, index) in displayedFiles"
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

        <!-- 上传进度 -->
        <div v-if="file.status === 'uploading'" class="upload-progress">
          <el-progress
            :percentage="file.percentage || 0"
            :status="file.status === 'error' ? 'exception' : undefined"
          />
        </div>

        <!-- 上传状态 -->
        <div class="file-status">
          <el-icon v-if="file.status === 'success'" class="success-icon">
            <Check />
          </el-icon>
          <el-icon v-else-if="file.status === 'error'" class="error-icon">
            <Close />
          </el-icon>
          <el-icon v-else-if="file.status === 'uploading'" class="uploading-icon">
            <Loading />
          </el-icon>

          <span class="status-text">
            {{ getStatusText(file) }}
          </span>

          <!-- 删除按钮 -->
          <el-button
            v-if="file.status !== 'uploading'"
            type="text"
            size="small"
            @click="removeFile(file)"
            class="remove-btn"
          >
            删除
          </el-button>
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

    <!-- 操作按钮 -->
    <div v-if="fileList.length > 0" class="upload-actions">
      <el-button
        type="primary"
        @click="startUpload"
        :loading="uploading"
        :disabled="!canUpload"
      >
        {{ uploading ? '上传中...' : '开始上传' }}
      </el-button>

      <el-button @click="clearFiles" :disabled="uploading">
        清空列表
      </el-button>

      <el-button @click="selectFiles" :disabled="uploading">
        添加文件
      </el-button>
    </div>

    <!-- 总体进度 -->
    <div v-if="uploading && fileList.length > 0" class="overall-progress">
      <div class="progress-info">
        <span>上传进度: {{ completedCount }} / {{ fileList.length }}</span>
        <span>{{ overallPercentage }}%</span>
      </div>
      <el-progress :percentage="overallPercentage" />
    </div>

    <!-- 上传设置 -->
    <el-collapse class="upload-settings">
      <el-collapse-item title="上传设置">
        <el-form :model="uploadSettings" label-width="100px" size="small">
          <el-form-item label="最大文件大小">
            <el-input-number
              v-model="uploadSettings.maxFileSize"
              :min="1"
              :max="1024"
              controls-position="right"
            />
            <span style="margin-left: 10px;">MB</span>
          </el-form-item>

          <el-form-item label="最大并发数">
            <el-input-number
              v-model="uploadSettings.maxConcurrency"
              :min="1"
              :max="10"
              controls-position="right"
            />
          </el-form-item>

          <el-form-item label="重试次数">
            <el-input-number
              v-model="uploadSettings.retryCount"
              :min="0"
              :max="5"
              controls-position="right"
            />
          </el-form-item>
        </el-form>
      </el-collapse-item>
    </el-collapse>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useConfigStore } from '../stores/configStore'
import { useUploadStore } from '../stores/uploadStore'
import { uploadMultipleFiles } from '../utils/minio'
import { formatFileSize } from '../utils/format'
import { ElMessage } from 'element-plus'
import {
  UploadFilled,
  Document,
  Picture,
  Check,
  Close,
  Loading
} from '@element-plus/icons-vue'

// 组件引用
const uploadRef = ref(null)

// 状态管理
const configStore = useConfigStore()
const uploadStore = useUploadStore()

// 响应式数据
const fileList = computed(() => uploadStore.pendingFiles)
const uploading = ref(false)
const completedCount = ref(0)
const maxVisible = 5
const showAll = ref(false)
const displayedFiles = computed(() => showAll.value ? fileList.value : fileList.value.slice(0, maxVisible))
const showList = defineModel('showList', { type: Boolean, default: true })

// 上传设置
const uploadSettings = ref({
  maxFileSize: 100, // MB
  maxConcurrency: 3,
  retryCount: 2
})

// 计算属性
const canUpload = computed(() => {
  return fileList.value.length > 0 &&
         !uploading.value &&
         configStore.selectedServer &&
         isServerConfigValid.value
})

const isServerConfigValid = computed(() => {
  const server = configStore.selectedServer
  return server && server.endpoint && server.bucket &&
         server.accessKey && server.secretKey
})

const overallPercentage = computed(() => {
  if (fileList.value.length === 0) return 0
  return Math.round((completedCount.value / fileList.value.length) * 100)
})

// 方法
const handleFileChange = (file) => {
  // 验证文件大小
  if (file.size > uploadSettings.value.maxFileSize * 1024 * 1024) {
    ElMessage.error(`文件 "${file.name}" 大小超过限制 (${uploadSettings.value.maxFileSize}MB)`)
    return
  }

  // 添加到文件列表
  const fileItem = {
    uid: Date.now() + Math.random(),
    name: file.name,
    size: file.size,
    type: file.raw?.type || file.type,
    raw: file.raw,
    status: 'ready',
    percentage: 0
  }

  uploadStore.addFile(fileItem)
  if (fileList.value.length <= maxVisible) {
    showAll.value = false
  }
}

const beforeUpload = (file) => {
  // 阻止自动上传
  return false
}

const removeFile = (file) => uploadStore.removeByUid(file.uid)

const clearFiles = () => {
  uploadStore.clear()
  completedCount.value = 0
  showAll.value = false
}

const selectFiles = () => {
  uploadRef.value?.$el.querySelector('input[type="file"]').click()
}

const startUpload = async () => {
  if (!canUpload.value) {
    ElMessage.warning('请先配置服务器信息并选择文件')
    return
  }

  uploading.value = true
  completedCount.value = 0

  // 重置文件状态
  fileList.value.forEach(file => {
    file.status = 'ready'
    file.percentage = 0
  })

  try {
    const server = configStore.selectedServer
    const snapshotUids = fileList.value.map(f => f.uid)
    const files = fileList.value.map(f => f.raw)

    // 单个文件进度回调
    const onFileProgress = (index, progress) => {
      const uid = snapshotUids[index]
      if (uid) uploadStore.updateByUid(uid, { percentage: Math.round(progress.percentage || 0), status: 'uploading' })
    }

    // 总体进度回调
    const onOverallProgress = (completed, total) => {
      completedCount.value = completed
    }

    // 开始上传
    const results = await uploadMultipleFiles(
      files,
      server,
      onFileProgress,
      onOverallProgress
    )

    // 更新文件状态和结果
    results.forEach((result, index) => {
      const uid = snapshotUids[index]
      if (!uid) return
      if (result.error) {
        uploadStore.updateByUid(uid, { status: 'error', errorMessage: result.error })
      } else {
        uploadStore.updateByUid(uid, { status: 'success', result })
      }
    })

    // 保存上传记录
    const successFiles = results.filter(r => !r.error)
    if (successFiles.length > 0) {
      configStore.saveUploadRecord(successFiles)
      // 主动通知对象浏览器刷新（立即 + 延时一次，缓解列表延迟）
      try {
        window.dispatchEvent(new Event('object-browser-refresh'))
        setTimeout(() => window.dispatchEvent(new Event('object-browser-refresh')), 600)
      } catch {}
      ElMessage.success(`成功上传 ${successFiles.length} 个文件`)
    }

    if (results.some(r => r.error)) {
      const errorCount = results.filter(r => r.error).length
      ElMessage.warning(`${errorCount} 个文件上传失败`)
    }

  } catch (error) {
    console.error('上传失败:', error)
    ElMessage.error('上传失败: ' + error.message)
  } finally {
    uploading.value = false
  }
}

const getStatusText = (file) => {
  switch (file.status) {
    case 'ready':
      return '等待上传'
    case 'uploading':
      return '上传中...'
    case 'success':
      return '上传成功'
    case 'error':
      return file.errorMessage || '上传失败'
    default:
      return '未知状态'
  }
}

// 暴露给父组件的方法
defineExpose({
  clearFiles,
  getFileList: () => fileList.value,
  getSuccessFiles: () => fileList.value.filter(f => f.status === 'success')
})

// 生命周期
onMounted(() => {
  configStore.loadConfig()
})
</script>

<style scoped>
.file-upload {
  min-height: 400px;
}

.upload-area {
  width: 100%;
  margin-bottom: 20px;
}

.upload-content {
  padding: 40px 20px;
  text-align: center;
}

.upload-icon {
  font-size: 48px;
  color: #409eff;
  margin-bottom: 16px;
}

.upload-text p {
  margin: 8px 0;
}

.upload-hint {
  font-size: 12px;
  color: #999;
}

.file-list {
  margin-top: 20px;
}

.file-list h4 {
  margin-bottom: 15px;
  color: #333;
}

.file-item {
  border: 1px solid #ebeef5;
  border-radius: 4px;
  padding: 12px;
  margin-bottom: 10px;
  transition: all 0.3s;
}

.file-item.uploading {
  border-color: #e6a23c;
  background-color: #fdf6ec;
}

.file-item.success {
  border-color: #67c23a;
  background-color: #f0f9ff;
}

.file-item.error {
  border-color: #f56c6c;
  background-color: #fef0f0;
}

.file-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.file-name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
}

.file-details {
  display: flex;
  gap: 15px;
  font-size: 12px;
  color: #666;
}

.upload-progress {
  margin: 10px 0;
}

.file-status {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}

.success-icon {
  color: #67c23a;
}

.error-icon {
  color: #f56c6c;
}

.uploading-icon {
  color: #e6a23c;
  animation: rotate 1s linear infinite;
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.status-text {
  flex: 1;
}

.remove-btn {
  color: #f56c6c;
  padding: 0 8px;
}

.upload-actions {
  margin: 20px 0;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.overall-progress {
  margin-top: 20px;
  padding: 15px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
  font-size: 14px;
}

.upload-settings {
  margin-top: 20px;
}
.more-tip { color:#666; font-size: 12px; margin-top: 6px; }
</style>