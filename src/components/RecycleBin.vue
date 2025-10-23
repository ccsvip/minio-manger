<template>
  <div class="recycle-bin">
    <div class="toolbar">
      <el-input v-model="prefix" placeholder="回收站子路径过滤(可选)" clearable class="prefix-input"/>
      <el-button type="primary" :loading="loading" @click="load">刷新</el-button>
      <el-button type="danger" :disabled="selected.length===0" @click="purge">永久删除</el-button>
    </div>
    <el-table :data="items" height="420" v-loading="loading" size="small" @selection-change="onSelection">
      <el-table-column type="selection" width="48"/>
      <el-table-column prop="key" label="回收站对象" min-width="300"/>
      <el-table-column prop="lastModified" label="时间" width="180"/>
      <el-table-column label="操作" width="200">
        <template #default="{row}">
          <el-button size="small" @click="restore(row)">恢复</el-button>
          <el-button size="small" type="danger" @click="purgeOne(row)">永久删除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useConfigStore } from '../stores/configStore'
import { listRecycle, restoreFromRecycle, purgeRecycle } from '../utils/minio'
import { ElMessage, ElMessageBox } from 'element-plus'

const configStore = useConfigStore()
const server = computed(() => configStore.selectedServer)

const prefix = ref('')
const items = ref([])
const loading = ref(false)
const selected = ref([])

const load = async () => {
  if (!server.value) return
  loading.value = true
  try {
    const res = await listRecycle(server.value, { prefix: prefix.value, maxKeys: 200 })
    items.value = res.objects || []
  } catch (e) {
    ElMessage.error('加载回收站失败: ' + e.message)
  } finally {
    loading.value = false
  }
}

const onSelection = (rows) => { selected.value = rows }

const restore = async (row) => {
  try {
    await restoreFromRecycle(server.value, row.key, null)
    ElMessage.success('已恢复')
    load()
  } catch (e) {
    ElMessage.error('恢复失败: ' + e.message)
  }
}

const purgeOne = async (row) => {
  try {
    await ElMessageBox.confirm('确认永久删除该对象？不可恢复。', '永久删除', { type: 'warning' })
    await purgeRecycle(server.value, [row.key])
    ElMessage.success('已删除')
    load()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error('删除失败: ' + (e.message || e))
  }
}

const purge = async () => {
  try {
    await ElMessageBox.confirm(`确认永久删除选中的 ${selected.value.length} 个对象？不可恢复。`, '永久删除', { type: 'warning' })
    const keys = selected.value.map(r => r.key)
    await purgeRecycle(server.value, keys)
    ElMessage.success('已删除')
    load()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error('删除失败: ' + (e.message || e))
  }
}

onMounted(load)
</script>

<style scoped>
.recycle-bin { width: 100%; }
.toolbar { display:flex; gap:8px; margin-bottom:10px; }
.prefix-input { max-width: 320px; }
</style>
