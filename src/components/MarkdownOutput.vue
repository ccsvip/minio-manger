<template>
  <div class="markdown-output">
    <!-- 空状态 -->
    <div v-if="files.length === 0" class="empty-state">
      <el-empty description="暂无文件生成Markdown" />
    </div>

    <!-- Markdown生成器 -->
    <div v-else>
      <!-- 生成选项 -->
      <div class="generation-options">
        <el-form :model="options" label-width="120px" size="small">
          <el-row :gutter="20">
            <el-col :span="8">
              <el-form-item label="包含标题">
                <el-switch v-model="options.includeTitle" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="包含文件大小">
                <el-switch v-model="options.includeFileSize" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="按类型分组">
                <el-switch v-model="options.groupByType" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row>
            <el-col :span="12">
              <el-form-item label="标题">
                <el-input
                  v-model="options.title"
                  placeholder="文件列表"
                  :disabled="!options.includeTitle"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="链接格式">
                <el-select v-model="options.linkFormat" placeholder="选择链接格式">
                  <el-option label="带图标" value="icon" />
                  <el-option label="纯文本" value="text" />
                  <el-option label="仅文件名" value="name" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>

        <div class="action-buttons">
          <el-button
            type="primary"
            @click="generateMarkdown"
            :disabled="files.length === 0"
          >
            生成Markdown
          </el-button>
          <el-button @click="resetOptions">
            重置选项
          </el-button>
        </div>
      </div>

      <!-- Markdown预览 -->
      <div v-if="markdownContent" class="markdown-preview">
        <div class="preview-header">
          <h4>Markdown预览</h4>
          <div class="preview-actions">
            <el-button
              size="small"
              @click="copyMarkdown"
              :disabled="!markdownContent || copying"
            >
              <el-icon><CopyDocument /></el-icon>
              复制
            </el-button>
            <el-button
              size="small"
              @click="downloadMarkdown"
              :disabled="!markdownContent"
            >
              <el-icon><Download /></el-icon>
              下载
            </el-button>
            <el-button
              size="small"
              @click="clearMarkdown"
            >
              清空
            </el-button>
          </div>
        </div>

        <div class="preview-content">
          <el-input
            v-model="markdownContent"
            type="textarea"
            :rows="15"
            readonly
            class="markdown-textarea"
          />
        </div>

        <!-- 渲染预览 -->
        <div class="rendered-preview">
          <h4>渲染效果预览</h4>
          <div class="rendered-content" v-html="renderedMarkdown"></div>
        </div>
      </div>

      <!-- 快速模板 -->
      <div class="quick-templates">
        <h4>快速模板</h4>
        <div class="template-buttons">
          <el-button
            size="small"
            @click="applyTemplate('image-gallery')"
            :disabled="!hasImages"
          >
            图片画廊
          </el-button>
          <el-button
            size="small"
            @click="applyTemplate('file-list')"
          >
            文件列表
          </el-button>
          <el-button
            size="small"
            @click="applyTemplate('document-index')"
            :disabled="!hasDocuments"
          >
            文档索引
          </el-button>
          <el-button
            size="small"
            @click="applyTemplate('media-list')"
            :disabled="!hasMedia"
          >
            媒体文件
          </el-button>
        </div>
      </div>

      <!-- 统计信息 -->
      <div class="statistics">
        <h4>文件统计</h4>
        <el-row :gutter="20">
          <el-col :span="6">
            <el-statistic title="总文件数" :value="files.length" />
          </el-col>
          <el-col :span="6">
            <el-statistic title="图片" :value="imageCount" />
          </el-col>
          <el-col :span="6">
            <el-statistic title="文档" :value="documentCount" />
          </el-col>
          <el-col :span="6">
            <el-statistic title="其他" :value="otherCount" />
          </el-col>
        </el-row>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useConfigStore } from '../stores/configStore'
import {
  generateMarkdownContent,
  generateMarkdownLink,
  generateTextLink,
  getFileType,
  formatFileSize,
  downloadFile,
  copyToClipboard
} from '../utils/format'
import { marked } from 'marked'
import { ElMessage } from 'element-plus'
import {
  CopyDocument,
  Download
} from '@element-plus/icons-vue'

// 状态管理
const configStore = useConfigStore()

// 响应式数据
const files = ref([])
const markdownContent = ref('')
const copying = ref(false)
const renderedMarkdown = ref('')

// 生成选项
const options = ref({
  includeTitle: true,
  includeFileSize: false,
  groupByType: false,
  title: '文件列表',
  linkFormat: 'icon'
})

// 计算属性
const processedFiles = computed(() => {
  return files.value.map(file => ({
    ...file,
    type: getFileType(file.type || '', file.originalName)
  }))
})

const hasImages = computed(() => {
  return processedFiles.value.some(file => file.type === 'image')
})

const hasDocuments = computed(() => {
  return processedFiles.value.some(file =>
    ['pdf', 'word', 'excel', 'powerpoint', 'text'].includes(file.type)
  )
})

const hasMedia = computed(() => {
  return processedFiles.value.some(file =>
    ['image', 'video', 'audio'].includes(file.type)
  )
})

const imageCount = computed(() => {
  return processedFiles.value.filter(file => file.type === 'image').length
})

const documentCount = computed(() => {
  return processedFiles.value.filter(file =>
    ['pdf', 'word', 'excel', 'powerpoint', 'text'].includes(file.type)
  ).length
})

const otherCount = computed(() => {
  return files.value.length - imageCount.value - documentCount.value
})

// 方法
const loadFiles = () => {
  // 从链接结果组件获取文件
  if (configStore.uploadHistory.length > 0) {
    const latestRecord = configStore.uploadHistory[0]
    files.value = latestRecord.files.filter(file => !file.error)
  } else {
    files.value = []
  }
}

const generateMarkdown = () => {
  if (processedFiles.value.length === 0) {
    ElMessage.warning('没有可用的文件')
    return
  }

  try {
    // 根据链接格式处理文件
    let filesToProcess = processedFiles.value

    if (options.value.linkFormat === 'text') {
      // 纯文本格式
      filesToProcess = processedFiles.value.map(file => ({
        ...file,
        markdownLink: generateTextLink(file)
      }))
    } else if (options.value.linkFormat === 'name') {
      // 仅文件名格式
      filesToProcess = processedFiles.value.map(file => ({
        ...file,
        markdownLink: `[${file.originalName}](${file.url})`
      }))
    } else {
      // 默认带图标格式
      filesToProcess = processedFiles.value.map(file => ({
        ...file,
        markdownLink: generateMarkdownLink(file)
      }))
    }

    markdownContent.value = generateMarkdownContent(filesToProcess, options.value)
    updateRenderedPreview()

    ElMessage.success('Markdown生成成功')
  } catch (error) {
    ElMessage.error('生成失败: ' + error.message)
  }
}

const updateRenderedPreview = () => {
  try {
    renderedMarkdown.value = marked.parse(markdownContent.value)
  } catch (error) {
    console.error('Markdown渲染失败:', error)
    renderedMarkdown.value = '<p>渲染失败</p>'
  }
}

const copyMarkdown = async () => {
  copying.value = true
  try {
    const result = await copyToClipboard(markdownContent.value)
    if (result.success) {
      ElMessage.success('Markdown已复制到剪贴板')
    } else {
      ElMessage.error('复制失败: ' + result.message)
    }
  } catch (error) {
    ElMessage.error('复制失败: ' + error.message)
  } finally {
    copying.value = false
  }
}

const downloadMarkdown = () => {
  try {
    const filename = `markdown-export-${new Date().toISOString().slice(0, 10)}.md`
    downloadFile(markdownContent.value, filename, 'text/markdown')
    ElMessage.success('Markdown文件下载成功')
  } catch (error) {
    ElMessage.error('下载失败: ' + error.message)
  }
}

const clearMarkdown = () => {
  markdownContent.value = ''
  renderedMarkdown.value = ''
}

const resetOptions = () => {
  options.value = {
    includeTitle: true,
    includeFileSize: false,
    groupByType: false,
    title: '文件列表',
    linkFormat: 'icon'
  }
}

const applyTemplate = (templateType) => {
  switch (templateType) {
    case 'image-gallery':
      options.value = {
        includeTitle: true,
        includeFileSize: false,
        groupByType: true,
        title: '图片画廊',
        linkFormat: 'icon'
      }
      break

    case 'file-list':
      options.value = {
        includeTitle: true,
        includeFileSize: true,
        groupByType: false,
        title: '文件列表',
        linkFormat: 'text'
      }
      break

    case 'document-index':
      options.value = {
        includeTitle: true,
        includeFileSize: false,
        groupByType: true,
        title: '文档索引',
        linkFormat: 'icon'
      }
      break

    case 'media-list':
      options.value = {
        includeTitle: true,
        includeFileSize: true,
        groupByType: true,
        title: '媒体文件列表',
        linkFormat: 'icon'
      }
      break
  }

  generateMarkdown()
}

// 监听选项变化，自动重新生成
watch(() => options.value, () => {
  if (files.value.length > 0) {
    generateMarkdown()
  }
}, { deep: true })

// 监听文件变化
watch(() => files.value, () => {
  if (files.value.length > 0 && markdownContent.value) {
    generateMarkdown()
  }
}, { deep: true })

// 监听上传历史变化
const watchUploadHistory = () => {
  loadFiles()
  if (files.value.length > 0) {
    generateMarkdown()
  }
}

// 暴露给父组件的方法
defineExpose({
  loadFiles,
  generateMarkdown,
  getMarkdownContent: () => markdownContent.value
})

// 定时检查上传历史变化
const startHistoryWatcher = () => {
  setInterval(() => {
    configStore.loadHistory()
    if (configStore.uploadHistory.length > 0) {
      const latestRecord = configStore.uploadHistory[0]
      const newFiles = latestRecord.files.filter(file => !file.error)

      // 检查是否有新文件
      if (newFiles.length !== files.value.length) {
        loadFiles()
        if (files.value.length > 0) {
          generateMarkdown()
        }
      }
    }
  }, 2000) // 每2秒检查一次
}

// 初始化
loadFiles()
if (files.value.length > 0) {
  generateMarkdown()
}
startHistoryWatcher()
</script>

<style scoped>
.markdown-output {
  min-height: 400px;
}

.empty-state {
  padding: 40px 20px;
  text-align: center;
}

.generation-options {
  margin-bottom: 20px;
  padding: 15px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.action-buttons {
  margin-top: 15px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.markdown-preview {
  margin-top: 20px;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.preview-header h4 {
  margin: 0;
}

.preview-actions {
  display: flex;
  gap: 8px;
}

.markdown-textarea {
  font-family: 'Courier New', monospace;
}

.rendered-preview {
  margin-top: 20px;
}

.rendered-preview h4 {
  margin-bottom: 10px;
}

.rendered-content {
  padding: 15px;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  background-color: #fafafa;
  min-height: 100px;
}

.rendered-content :deep(img) {
  max-width: 100%;
  height: auto;
}

.rendered-content :deep(pre) {
  background-color: #f5f5f5;
  padding: 10px;
  border-radius: 4px;
  overflow-x: auto;
}

.rendered-content :deep(code) {
  background-color: #f5f5f5;
  padding: 2px 4px;
  border-radius: 3px;
  font-size: 0.9em;
}

.quick-templates {
  margin-top: 30px;
}

.quick-templates h4 {
  margin-bottom: 10px;
}

.template-buttons {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.statistics {
  margin-top: 30px;
  padding: 20px;
  background-color: #f9f9f9;
  border-radius: 4px;
}

.statistics h4 {
  margin-bottom: 15px;
}
</style>