<template>
  <div class="home">
    <el-row :gutter="20">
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

      <!-- 中间：文件上传 -->
      <el-col :span="8">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>文件上传</span>
            </div>
          </template>
          <FileUpload />
        </el-card>
      </el-col>

      <!-- 右侧：链接结果 -->
      <el-col :span="8">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>链接结果</span>
            </div>
          </template>
          <LinkResult />
        </el-card>
      </el-col>
    </el-row>

    <!-- 底部：Markdown输出 -->
    <el-row style="margin-top: 20px;">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>Markdown格式输出</span>
            </div>
          </template>
          <MarkdownOutput />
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

    <!-- 回收站：单独一行 -->
    <el-row style="margin-top: 20px;">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>回收站</span>
            </div>
          </template>
          <RecycleBin />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import ServerConfig from '../components/ServerConfig.vue'
import FileUpload from '../components/FileUpload.vue'
import LinkResult from '../components/LinkResult.vue'
import MarkdownOutput from '../components/MarkdownOutput.vue'
import ObjectBrowser from '../components/ObjectBrowser.vue'
import RecycleBin from '../components/RecycleBin.vue'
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
</style>