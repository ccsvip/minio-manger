<template>
  <div class="home">
    <el-row :gutter="20" type="flex" align="top" class="top-row">
      <!-- 左侧：服务器配置 -->
      <el-col :span="8">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>MinIO服务器配置</span>
            </div>
          </template>
          <ServerConfig />
        </el-card>
      </el-col>

      <!-- 中间：文件上传（隐藏列表） -->
      <el-col :span="8">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>文件上传</span>
            </div>
          </template>
          <FileUpload :show-list="false" />
        </el-card>
      </el-col>

      <!-- 右侧：待上传列表（替换原链接结果） -->
      <el-col :span="8">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>待上传列表</span>
            </div>
          </template>
          <UploadPendingList />
        </el-card>
      </el-col>
    </el-row>

    

    <!-- 对象浏览：单独一行 -->
    <el-row style="margin-top: 20px;">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>对象浏览器</span>
            </div>
          </template>
          <ObjectBrowser />
        </el-card>
      </el-col>
    </el-row>

    
  </div>
</template>

<script setup>
import ServerConfig from '../components/ServerConfig.vue'
import FileUpload from '../components/FileUpload.vue'
import UploadPendingList from '../components/UploadPendingList.vue'
import ObjectBrowser from '../components/ObjectBrowser.vue'
</script>

<style scoped>
.home {
  max-width: 1400px;
  margin: 0 auto;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
}
.top-row :deep(.el-col) { display: flex; }
.top-row :deep(.el-card) { width: 100%; margin-top: 0; }
</style>