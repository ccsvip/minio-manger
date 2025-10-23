<template>
  <div class="server-config">
    <!-- 服务器选择（下拉） -->
    <div class="server-picker">
      <el-select
        v-model="selectedServerId"
        @change="onServerChange"
        class="server-select"
        placeholder="选择服务器"
      >
        <el-option
          v-for="server in servers"
          :key="server.id"
          :value="server.id"
          :label="`服务器${server.endpoint || '未配置'} 桶${server.bucket || '未配置'}`"
        />
      </el-select>
      <div class="server-actions">
        <el-button size="small" @click="addServer">新增服务器</el-button>
        <el-button size="small" type="danger" :disabled="servers.length <= 1" @click="removeCurrentServer">删除当前</el-button>
      </div>
    </div>

    <!-- 配置表单 -->
    <el-form :model="currentServer" label-width="80px" class="config-form">
      <el-form-item label="服务器名称">
        <el-input
          v-model="currentServer.name"
          placeholder="输入服务器名称"
          @blur="updateServer('name', currentServer.name)"
        />
      </el-form-item>

      <el-form-item label="MinIO地址">
        <el-input
          v-model="currentServer.endpoint"
          placeholder="http://localhost:9000"
          @blur="updateServer('endpoint', currentServer.endpoint)"
        />
      </el-form-item>

      <el-form-item label="桶名称">
        <el-input
          v-model="currentServer.bucket"
          placeholder="输入桶名称"
          @blur="updateServer('bucket', currentServer.bucket)"
        />
      </el-form-item>

      <el-form-item label="AccessKey">
        <el-input
          v-model="currentServer.accessKey"
          type="password"
          placeholder="输入AccessKey"
          show-password
          @blur="updateServer('accessKey', currentServer.accessKey)"
        />
      </el-form-item>

      <el-form-item label="SecretKey">
        <el-input
          v-model="currentServer.secretKey"
          type="password"
          placeholder="输入SecretKey"
          show-password
          @blur="updateServer('secretKey', currentServer.secretKey)"
        />
      </el-form-item>
    </el-form>

    <!-- 操作按钮 -->
    <div class="action-buttons">
      <el-button
        type="primary"
        @click="testConnection"
        :loading="testing"
        :disabled="!isConfigValid"
      >
        测试连接
      </el-button>

      <el-button @click="exportConfig">
        导出配置
      </el-button>

      <el-upload
        :show-file-list="false"
        accept=".json"
        :before-upload="importConfig"
      >
        <el-button>导入配置</el-button>
      </el-upload>
    </div>

    <!-- 连接状态显示 -->
    <el-alert
      v-if="connectionStatus"
      :title="connectionStatus.message"
      :type="connectionStatus.success ? 'success' : 'error'"
      :closable="false"
      style="margin-top: 10px;"
    />

    <!-- 配置提示 -->
    <el-collapse style="margin-top: 20px;">
      <el-collapse-item title="配置说明">
        <div class="config-tips">
          <h4>填写说明：</h4>
          <ul>
            <li><strong>MinIO地址：</strong>完整的MinIO服务地址，如 http://localhost:9000</li>
            <li><strong>桶名称：</strong>已创建的存储桶名称</li>
            <li><strong>AccessKey：</strong>MinIO访问密钥</li>
            <li><strong>SecretKey：</strong>MinIO秘密密钥</li>
          </ul>
          <h4>安全提示：</h4>
          <ul>
            <li>密钥信息将加密存储在浏览器本地</li>
            <li>建议定期更换密钥</li>
            <li>不要在不安全的设备上保存密钥</li>
          </ul>
        </div>
      </el-collapse-item>
    </el-collapse>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useConfigStore } from '../stores/configStore'
import { testMinioConnection } from '../utils/minio'
import { ElMessage } from 'element-plus'

const configStore = useConfigStore()

// 响应式数据
const selectedServerId = ref(1)
const testing = ref(false)
const connectionStatus = ref(null)

// 计算属性
const servers = computed(() => configStore.servers)
const currentServer = computed(() => {
  return servers.value.find(server => server.id === selectedServerId.value) || servers.value[0]
})

const isConfigValid = computed(() => {
  return currentServer.value.endpoint &&
         currentServer.value.bucket &&
         currentServer.value.accessKey &&
         currentServer.value.secretKey
})

// 方法
const onServerChange = (serverId) => {
  selectedServerId.value = serverId
  configStore.selectServer(serverId)
  connectionStatus.value = null
}

const updateServer = (field, value) => {
  configStore.updateServer(selectedServerId.value, field, value)
}

const addServer = () => {
  configStore.addServer()
  selectedServerId.value = configStore.selectedServerId
}

const removeCurrentServer = () => {
  const removed = configStore.removeServer(selectedServerId.value)
  if (removed) {
    selectedServerId.value = configStore.selectedServerId
  }
}

const testConnection = async () => {
  if (!isConfigValid.value) {
    ElMessage.warning('请先填写完整的配置信息')
    return
  }

  testing.value = true
  connectionStatus.value = null

  try {
    const result = await testMinioConnection(currentServer.value)
    connectionStatus.value = result

    if (result.success) {
      ElMessage.success('连接测试成功')
    } else {
      ElMessage.error('连接测试失败: ' + result.message)
    }
  } catch (error) {
    connectionStatus.value = {
      success: false,
      message: '连接测试失败: ' + error.message
    }
    ElMessage.error('连接测试失败: ' + error.message)
  } finally {
    testing.value = false
  }
}

const exportConfig = () => {
  try {
    const config = configStore.exportConfig()
    const dataStr = JSON.stringify(config, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })

    const link = document.createElement('a')
    link.href = URL.createObjectURL(dataBlob)
    link.download = `minio-config-${new Date().toISOString().slice(0, 10)}.json`
    link.click()

    URL.revokeObjectURL(link.href)
    ElMessage.success('配置导出成功')
  } catch (error) {
    ElMessage.error('配置导出失败: ' + error.message)
  }
}

const importConfig = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const config = JSON.parse(e.target.result)
        const success = configStore.importConfig(config)

        if (success) {
          selectedServerId.value = configStore.selectedServerId
          ElMessage.success('配置导入成功')
        } else {
          ElMessage.error('配置格式错误')
        }
        resolve(false)
      } catch (error) {
        ElMessage.error('配置文件解析失败: ' + error.message)
        reject(error)
      }
    }
    reader.readAsText(file)
  })
}

// 生命周期
onMounted(() => {
  configStore.loadConfig()
  selectedServerId.value = configStore.selectedServerId
})
</script>

<style scoped>
.server-config {
  padding: 10px 0;
}

.server-picker { display: flex; gap: 10px; align-items: center; margin-bottom: 16px; }
.server-select { flex: 1; }
.server-actions { display: flex; gap: 8px; }

.config-form {
  margin-bottom: 20px;
}

.action-buttons {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.config-tips {
  font-size: 14px;
  color: #666;
}

.config-tips h4 {
  margin: 10px 0 5px 0;
  color: #333;
}

.config-tips ul {
  margin: 0;
  padding-left: 20px;
}

.config-tips li {
  margin: 5px 0;
  line-height: 1.5;
}
</style>