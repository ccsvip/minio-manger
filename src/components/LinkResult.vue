<template>
  <div class="link-result">
    <!-- 空状态 -->
    <div v-if="currentFiles.length === 0" class="empty-state">
      <el-empty description="暂无上传记录" />
    </div>

    <!-- 文件链接列表 -->
    <div v-else>
      <!-- 操作栏 -->
      <div class="toolbar">
        <div class="toolbar-left">
          <span class="file-count">共 {{ currentFiles.length }} 个文件</span>
          <el-tag v-if="successCount > 0" type="success" size="small">
            成功: {{ successCount }}
          </el-tag>
          <el-tag v-if="errorCount > 0" type="danger" size="small">
            失败: {{ errorCount }}
          </el-tag>
        </div>
        <div class="toolbar-right">
          <el-button
            size="small"
            @click="refreshLinks"
            :disabled="loading"
          >
            <el-icon><Refresh /></el-icon>
            刷新
          </el-button>
          <el-button
            size="small"
            @click="clearCurrentLinks"
            :disabled="loading"
          >
            清空当前
          </el-button>
        </div>
      </div>

      <!-- 链接列表 -->
      <div class="link-list">
        <div
          v-for="(file, index) in currentFiles"
          :key="index"
          class="link-item"
          :class="{ 'has-error': file.error }"
        >
          <!-- 文件信息 -->
          <div class="file-info">
            <div class="file-icon">
              <el-icon>
                <Picture v-if="file.type && file.type.startsWith('image/')" />
                <Document v-else />
              </el-icon>
            </div>
            <div class="file-details">
              <div class="file-name">{{ file.originalName }}</div>
              <div class="file-meta">
                <span class="file-size">{{ formatFileSize(file.size) }}</span>
                <span class="file-type">{{ getTypeDisplayName(file.type) }}</span>
              </div>
            </div>
          </div>

          <!-- 链接操作 -->
          <div v-if="!file.error" class="link-actions">
            <div class="link-display">
              <el-input
                :model-value="file.url"
                readonly
                size="small"
                class="link-input"
              >
                <template #append>
                  <el-button
                    size="small"
                    @click="copyLink(file.url)"
                    :disabled="copying"
                  >
                    复制
                  </el-button>
                </template>
              </el-input>
            </div>

            <!-- 快速操作 -->
            <div class="quick-actions">
              <el-button
                size="small"
                type="primary"
                @click="copyMarkdownLink(file)"
                :disabled="copying"
              >
                复制MD
              </el-button>
              <el-button
                size="small"
                @click="showPreview(file)"
                v-if="file.type && file.type.startsWith('image/')"
              >
                预览
              </el-button>
              <el-button
                size="small"
                type="danger"
                @click="deleteFile(file)"
                :disabled="deleting"
              >
                删除
              </el-button>
            </div>
          </div>

          <!-- 错误信息 -->
          <div v-else class="error-info">
            <el-alert
              :title="file.error"
              type="error"
              :closable="false"
              show-icon
            />
          </div>
        </div>
      </div>

      <!-- 批量操作 -->
      <div class="batch-actions">
        <el-button
          type="primary"
          @click="copyAllLinks"
          :disabled="successFiles.length === 0 || copying"
        >
          复制所有链接
        </el-button>
        <el-button
          @click="copyAllMarkdown"
          :disabled="successFiles.length === 0 || copying"
        >
          复制所有Markdown
        </el-button>
      </div>
    </div>

    <!-- 图片预览对话框 -->
    <el-dialog
      v-model="previewVisible"
      title="图片预览"
      width="80%"
      :append-to-body="true"
    >
      <div class="image-preview">
        <img
          v-if="previewFile"
          :src="previewFile.url"
          :alt="previewFile.originalName"
          style="max-width: 100%; max-height: 70vh;"
        />
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useConfigStore } from '../stores/configStore'
import { formatFileSize, getFileType, getTypeDisplayName, generateMarkdownLink, copyToClipboard } from '../utils/format'
import { deleteFile as deleteMinioFile } from '../utils/minio'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Refresh,
  Picture,
  Document
} from '@element-plus/icons-vue'

// 状态管理
const configStore = useConfigStore()

// 响应式数据
const loading = ref(false)
const copying = ref(false)
const deleting = ref(false)
const currentFiles = ref([])
const previewVisible = ref(false)
const previewFile = ref(null)

// 计算属性
const successFiles = computed(() => {
  return currentFiles.value.filter(file => !file.error)
})

const successCount = computed(() => {
  return successFiles.value.length
})

const errorCount = computed(() => {
  return currentFiles.value.filter(file => file.error).length
})

// 方法
const loadCurrentLinks = () => {
  // 从最近的上传记录中加载文件
  if (configStore.uploadHistory.length > 0) {
    const latestRecord = configStore.uploadHistory[0]
    currentFiles.value = [...latestRecord.files]
  } else {
    currentFiles.value = []
  }
}

const refreshLinks = () => {
  loadCurrentLinks()
  ElMessage.success('链接已刷新')
}

const clearCurrentLinks = () => {
  currentFiles.value = []
  ElMessage.success('当前链接已清空')
}

const copyLink = async (url) => {
  copying.value = true
  try {
    const result = await copyToClipboard(url)
    if (result.success) {
      ElMessage.success('链接已复制到剪贴板')
    } else {
      ElMessage.error('复制失败: ' + result.message)
    }
  } catch (error) {
    ElMessage.error('复制失败: ' + error.message)
  } finally {
    copying.value = false
  }
}

const copyMarkdownLink = async (file) => {
  copying.value = true
  try {
    const markdownLink = generateMarkdownLink(file)
    const result = await copyToClipboard(markdownLink)

    if (result.success) {
      ElMessage.success('Markdown链接已复制到剪贴板')
    } else {
      ElMessage.error('复制失败: ' + result.message)
    }
  } catch (error) {
    ElMessage.error('复制失败: ' + error.message)
  } finally {
    copying.value = false
  }
}

const copyAllLinks = async () => {
  copying.value = true
  try {
    const links = successFiles.value.map(file => file.url).join('\n')
    const result = await copyToClipboard(links)

    if (result.success) {
      ElMessage.success(`已复制 ${successFiles.value.length} 个链接`)
    } else {
      ElMessage.error('复制失败: ' + result.message)
    }
  } catch (error) {
    ElMessage.error('复制失败: ' + error.message)
  } finally {
    copying.value = false
  }
}

const copyAllMarkdown = async () => {
  copying.value = true
  try {
    const markdownLinks = successFiles.value.map(file => generateMarkdownLink(file)).join('\n')
    const result = await copyToClipboard(markdownLinks)

    if (result.success) {
      ElMessage.success(`已复制 ${successFiles.value.length} 个Markdown链接`)
    } else {
      ElMessage.error('复制失败: ' + result.message)
    }
  } catch (error) {
    ElMessage.error('复制失败: ' + error.message)
  } finally {
    copying.value = false
  }
}

const showPreview = (file) => {
  previewFile.value = file
  previewVisible.value = true
}

const deleteFile = async (file) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除文件 "${file.originalName}" 吗？将移入回收站，可在后端恢复。`,
      '确认删除',
      {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    deleting.value = true

    // 从MinIO删除文件
    const server = configStore.selectedServer
    if (server && file.url) {
      const objectName = extractObjectNameFromUrl(file.url, server.bucket)
      if (objectName) {
        const result = await deleteMinioFile(server, objectName)
        if (result.success) {
          ElMessage.success('文件删除成功')
        } else {
          ElMessage.error('文件删除失败: ' + result.message)
        }
      }
    }

    // 从当前列表中删除
    const index = currentFiles.value.findIndex(f => f.originalName === file.originalName)
    if (index !== -1) {
      currentFiles.value.splice(index, 1)
    }

  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除操作失败: ' + error.message)
    }
  } finally {
    deleting.value = false
  }
}

const extractObjectNameFromUrl = (url, bucketName) => {
  try {
    const urlObj = new URL(url)
    const pathParts = urlObj.pathname.split('/')
    const bucketIndex = pathParts.findIndex(part => part === bucketName)

    if (bucketIndex !== -1 && bucketIndex < pathParts.length - 1) {
      return pathParts.slice(bucketIndex + 1).join('/')
    }
    return null
  } catch {
    return null
  }
}

// 监听上传历史变化
const watchUploadHistory = () => {
  loadCurrentLinks()
}

// 暴露给父组件的方法
defineExpose({
  loadCurrentLinks,
  refreshLinks,
  getCurrentFiles: () => currentFiles.value,
  getSuccessFiles: () => successFiles.value
})

// 生命周期
onMounted(() => {
  configStore.loadHistory()
  loadCurrentLinks()

  // 监听历史记录变化
  configStore.$subscribe((mutation, state) => {
    if (mutation.events?.key === 'uploadHistory') {
      watchUploadHistory()
    }
  })
})
</script>

<style scoped>
.link-result {
  min-height: 400px;
}

.empty-state {
  padding: 40px 20px;
  text-align: center;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  padding: 10px 0;
  border-bottom: 1px solid #ebeef5;
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.file-count {
  font-size: 14px;
  color: #666;
}

.toolbar-right {
  display: flex;
  gap: 8px;
}

.link-list {
  max-height: 400px;
  overflow-y: auto;
}

.link-item {
  border: 1px solid #ebeef5;
  border-radius: 4px;
  padding: 12px;
  margin-bottom: 10px;
  transition: all 0.3s;
}

.link-item:hover {
  border-color: #c6e2ff;
  background-color: #fafcff;
}

.link-item.has-error {
  border-color: #f56c6c;
  background-color: #fef0f0;
}

.file-info {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}

.file-icon {
  font-size: 24px;
  color: #409eff;
}

.file-details {
  flex: 1;
}

.file-name {
  font-weight: 500;
  margin-bottom: 4px;
  word-break: break-all;
}

.file-meta {
  display: flex;
  gap: 12px;
  font-size: 12px;
  color: #999;
}

.link-actions {
  margin-top: 10px;
}

.link-display {
  margin-bottom: 8px;
}

.link-input {
  width: 100%;
}

.quick-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.error-info {
  margin-top: 10px;
}

.batch-actions {
  margin-top: 20px;
  padding-top: 15px;
  border-top: 1px solid #ebeef5;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.image-preview {
  text-align: center;
}
</style>