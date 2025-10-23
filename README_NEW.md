# MinIO Link Converter

<div style="text-align: center; margin: 20px 0;">
  <button id="lang-toggle" style="padding: 8px 16px; font-size: 14px; cursor: pointer; border: 1px solid #ccc; border-radius: 4px; background: #f5f5f5;">
    🌐 English / 中文
  </button>
</div>

---

<!-- CHINESE SECTION -->
<div id="zh-content" style="display: block;">

# MinIO 链接转换工具

一个功能强大的文件管理工具，提供完整的 MinIO 对象存储增删改查（CRUD）操作，支持文件上传、预览、搜索和 Markdown 生成。

## ✨ 主要功能

### 📤 文件上传
- **拖拽上传** - 支持多文件拖拽到指定区域
- **批量上传** - 同时上传多个文件，支持进度跟踪
- **元数据保存** - 自动保存原始文件名到对象元数据
- **上传历史** - 记录所有成功上传的文件信息
- **待上传列表** - 实时显示待上传文件状态（就绪/上传中/成功/失败）

### 🔍 对象管理
- **对象列表** - 分页显示 MinIO bucket 中的所有对象
- **模糊搜索** - 客户端实时模糊匹配文件名
- **缩略图预览** - 
  - 📷 图片：显示原始图片缩略图
  - 🎬 视频：自动提取第一帧作为封面（避免黑帧）
- **智能预览** -
  - 图片：全屏预览
  - 视频：HTML5 播放器支持播放控制
- **原始名称显示** - 优先显示上传时的原始文件名（无扩展名）

### ✏️ 编辑操作
- **重命名/移动** - 修改对象名称或路径
- **单个删除** - 选中单个对象后删除（永久删除）
- **批量删除** - 支持多选后批量删除

### 📝 Markdown 生成
- **自动生成** - 为选中的对象生成 Markdown 链接
- **格式区分** -
  - 📷 图片：`![name](url)` 格式
  - 📄 其他：`[name](url)` 格式
- **直链支持** - 使用 MinIO 直链（无需预签名）
- **一键复制** - 生成后可直接复制到剪贴板

### ⏰ 高级特性
- **北京时间显示** - 所有时间戳自动转换为 UTC+8
- **上传后自动刷新** - 上传成功后自动更新对象列表
- **服务器配置** - 支持动态配置 MinIO 连接参数
  - Endpoint、Bucket、AccessKey、SecretKey
  - 支持 HTTP/HTTPS

## 🏗️ 项目架构

### 前端
- **框架**: Vue 3 + Vite
- **UI 库**: Element Plus
- **状态管理**: Pinia
- **API 通信**: fetch + 预签名 URL

### 后端
- **框架**: Python Flask + Flask-CORS
- **存储**: MinIO SDK
- **功能**: 预签名 URL 生成、CRUD 操作、元数据管理

## 📁 项目结构

```
project/
├── src/
│   ├── components/
│   │   ├── ObjectBrowser.vue      # 对象浏览器（列表、搜索、预览）
│   │   ├── FileUpload.vue         # 文件上传组件
│   │   ├── UploadPendingList.vue  # 待上传列表
│   │   ├── ServerConfig.vue       # 服务器配置
│   │   └── LinkResult.vue         # 链接结果展示
│   ├── stores/
│   │   ├── configStore.js         # 配置状态管理
│   │   └── uploadStore.js         # 上传状态管理
│   ├── utils/
│   │   ├── minio.js               # MinIO API 封装
│   │   └── format.js              # 格式化工具
│   └── views/
│       └── Home.vue               # 主页面布局
├── server.py                       # Flask 后端服务
├── server.js                       # Node.js 后端（备选）
└── package.json                    # 前端依赖
```

## 🚀 快速开始

### 前置要求
- Node.js >= 14
- Python >= 3.7
- MinIO 服务器（或兼容 S3 的对象存储）

### 安装依赖

**前端**
```bash
npm install
```

**后端**
```bash
pip install flask flask-cors minio
```

### 启动服务

**前端开发**
```bash
npm run dev
```
访问：`http://localhost:5173`

**后端服务**
```bash
python server.py
```
服务运行在：`http://localhost:5000`

### 配置 MinIO

在应用中填入以下信息：
- **Endpoint**: MinIO 服务地址（如 `192.168.2.251:9000`）
- **AccessKey**: MinIO 访问密钥
- **SecretKey**: MinIO 秘密密钥
- **Bucket**: 对象存储桶名称

## 📊 API 端点

### 文件操作
- `GET /objects/<bucket>` - 列举对象
- `GET /objects/<bucket>/meta` - 获取元数据
- `GET /objects/<bucket>/url` - 生成预签名 URL
- `POST /objects/<bucket>/move` - 移动/重命名
- `PATCH /objects/<bucket>/meta` - 更新元数据
- `DELETE /objects/<bucket>` - 删除对象

### 版本管理
- `GET /objects/<bucket>/versions` - 列举版本

### 其他
- `GET /health` - 健康检查
- `POST /test-connection` - 测试连接
- `POST /presigned-url` - 生成预签名 PUT URL

## 🎨 UI 布局

```
┌─────────────────────────────────────────────┐
│  服务器配置  │  文件上传  │  待上传列表     │
├─────────────────────────────────────────────┤
│                                             │
│          对象浏览器（搜索、表格、操作）     │
│          - 缩略图 | 名称 | 大小 | 时间      │
│          - 预览 | 重命名 | 删除             │
│                                             │
└─────────────────────────────────────────────┘
```

## 💡 使用场景

1. **内容管理** - 管理博客、文档、媒体文件
2. **资源分发** - 快速生成可分享的文件链接
3. **备份管理** - 集中管理备份文件
4. **协作存储** - 团队文件共享和管理

## 🔧 开发指南

### 添加新的文件类型支持

在 `ObjectBrowser.vue` 中更新 `isImage()` 或 `isVideo()` 函数：

```javascript
const isImage = (key) => {
  const lower = key.toLowerCase()
  return ['.png', '.jpg', '.jpeg', '.gif', ...].some(ext => lower.endsWith(ext))
}

const isVideo = (key) => {
  const lower = key.toLowerCase()
  return ['.mp4', '.webm', '.ogg', ...].some(ext => lower.endsWith(ext))
}
```

### 自定义 Markdown 格式

在 `ObjectBrowser.vue` 的 `openMarkdown()` 函数中修改模板：

```javascript
const openMarkdown = async () => {
  const lines = rows.map(r => {
    const url = buildDirectUrl(r.key)
    const title = displayName(r.key)
    return `[${title}](${url})` // 自定义格式
  })
  mdText.value = lines.join('\n')
}
```

## 🐛 故障排查

### 500 错误 - 元数据获取失败
- 检查后端日志
- 确认 MinIO 连接正常
- 尝试刷新页面

### 视频预览黑屏
- 确认视频格式支持（MP4、WebM 等）
- 检查视频文件是否完整
- 尝试更换浏览器

### 缩略图未显示
- 确认图片/视频文件可访问
- 检查跨域配置（CORS）
- 查看浏览器控制台错误

## 📄 许可

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

---

</div>

<!-- ENGLISH SECTION -->
<div id="en-content" style="display: none;">

# MinIO Link Converter

A powerful file management tool providing complete MinIO object storage CRUD (Create, Read, Update, Delete) operations, with support for file uploads, previews, search, and Markdown generation.

## ✨ Key Features

### 📤 File Upload
- **Drag & Drop** - Support multiple files dragged to the upload area
- **Batch Upload** - Upload multiple files simultaneously with progress tracking
- **Metadata Preservation** - Automatically save original filenames to object metadata
- **Upload History** - Record all successfully uploaded files
- **Pending List** - Real-time display of upload status (Ready/Uploading/Success/Failed)

### 🔍 Object Management
- **Object List** - Paginated view of all objects in MinIO bucket
- **Fuzzy Search** - Client-side real-time fuzzy filename matching
- **Thumbnail Preview** - 
  - 📷 Images: Display original image thumbnail
  - 🎬 Videos: Auto-extract first frame as cover (avoid black frames)
- **Smart Preview** -
  - Images: Full-screen preview
  - Videos: HTML5 player with playback controls
- **Original Name Display** - Prioritize showing original upload filename (without extension)

### ✏️ Edit Operations
- **Rename/Move** - Change object name or path
- **Single Delete** - Delete individual objects (permanent)
- **Batch Delete** - Multi-select and batch delete support

### 📝 Markdown Generation
- **Auto-generate** - Generate Markdown links for selected objects
- **Format Distinction** -
  - 📷 Images: `![name](url)` format
  - 📄 Others: `[name](url)` format
- **Direct Links** - Use MinIO direct links (no presigned URLs needed)
- **One-click Copy** - Copy to clipboard after generation

### ⏰ Advanced Features
- **Beijing Time Display** - All timestamps auto-convert to UTC+8
- **Auto-refresh on Upload** - Object list updates automatically after successful upload
- **Server Configuration** - Dynamic MinIO connection parameters
  - Endpoint, Bucket, AccessKey, SecretKey
  - HTTP/HTTPS support

## 🏗️ Project Architecture

### Frontend
- **Framework**: Vue 3 + Vite
- **UI Library**: Element Plus
- **State Management**: Pinia
- **API Communication**: fetch + Presigned URLs

### Backend
- **Framework**: Python Flask + Flask-CORS
- **Storage**: MinIO SDK
- **Functions**: Presigned URL generation, CRUD operations, metadata management

## 📁 Project Structure

```
project/
├── src/
│   ├── components/
│   │   ├── ObjectBrowser.vue      # Object browser (list, search, preview)
│   │   ├── FileUpload.vue         # File upload component
│   │   ├── UploadPendingList.vue  # Pending upload list
│   │   ├── ServerConfig.vue       # Server configuration
│   │   └── LinkResult.vue         # Link result display
│   ├── stores/
│   │   ├── configStore.js         # Configuration state management
│   │   └── uploadStore.js         # Upload state management
│   ├── utils/
│   │   ├── minio.js               # MinIO API wrapper
│   │   └── format.js              # Format utilities
│   └── views/
│       └── Home.vue               # Main layout
├── server.py                       # Flask backend service
├── server.js                       # Node.js backend (optional)
└── package.json                    # Frontend dependencies
```

## 🚀 Getting Started

### Prerequisites
- Node.js >= 14
- Python >= 3.7
- MinIO server (or S3-compatible object storage)

### Install Dependencies

**Frontend**
```bash
npm install
```

**Backend**
```bash
pip install flask flask-cors minio
```

### Start Services

**Frontend Development**
```bash
npm run dev
```
Visit: `http://localhost:5173`

**Backend Service**
```bash
python server.py
```
Service runs on: `http://localhost:5000`

### Configure MinIO

Fill in the following information in the application:
- **Endpoint**: MinIO service address (e.g., `192.168.2.251:9000`)
- **AccessKey**: MinIO access key
- **SecretKey**: MinIO secret key
- **Bucket**: Object storage bucket name

## 📊 API Endpoints

### File Operations
- `GET /objects/<bucket>` - List objects
- `GET /objects/<bucket>/meta` - Get metadata
- `GET /objects/<bucket>/url` - Generate presigned URL
- `POST /objects/<bucket>/move` - Move/rename
- `PATCH /objects/<bucket>/meta` - Update metadata
- `DELETE /objects/<bucket>` - Delete objects

### Version Management
- `GET /objects/<bucket>/versions` - List versions

### Others
- `GET /health` - Health check
- `POST /test-connection` - Test connection
- `POST /presigned-url` - Generate presigned PUT URL

## 🎨 UI Layout

```
┌─────────────────────────────────────────────┐
│  Server Config  │  File Upload  │  Upload List│
├─────────────────────────────────────────────┤
│                                             │
│       Object Browser (Search, Table, Actions)│
│       - Thumbnail | Name | Size | Time      │
│       - Preview | Rename | Delete           │
│                                             │
└─────────────────────────────────────────────┘
```

## 💡 Use Cases

1. **Content Management** - Manage blog posts, documents, media files
2. **Resource Distribution** - Quickly generate shareable file links
3. **Backup Management** - Centrally manage backup files
4. **Collaborative Storage** - Team file sharing and management

## 🔧 Development Guide

### Add Support for New File Types

Update `isImage()` or `isVideo()` functions in `ObjectBrowser.vue`:

```javascript
const isImage = (key) => {
  const lower = key.toLowerCase()
  return ['.png', '.jpg', '.jpeg', '.gif', ...].some(ext => lower.endsWith(ext))
}

const isVideo = (key) => {
  const lower = key.toLowerCase()
  return ['.mp4', '.webm', '.ogg', ...].some(ext => lower.endsWith(ext))
}
```

### Customize Markdown Format

Modify the template in `openMarkdown()` function in `ObjectBrowser.vue`:

```javascript
const openMarkdown = async () => {
  const lines = rows.map(r => {
    const url = buildDirectUrl(r.key)
    const title = displayName(r.key)
    return `[${title}](${url})` // Customize format
  })
  mdText.value = lines.join('\n')
}
```

## 🐛 Troubleshooting

### 500 Error - Metadata Fetch Failed
- Check backend logs
- Ensure MinIO connection is working
- Try refreshing the page

### Video Preview Shows Black Screen
- Confirm video format is supported (MP4, WebM, etc.)
- Check if video file is intact
- Try different browser

### Thumbnail Not Displaying
- Ensure image/video files are accessible
- Check CORS configuration
- Review browser console for errors

## 📄 License

MIT License

## 🤝 Contributing

Issues and Pull Requests are welcome!

---

</div>

<script>
document.getElementById('lang-toggle').addEventListener('click', function() {
  const zhContent = document.getElementById('zh-content');
  const enContent = document.getElementById('en-content');
  const isZh = zhContent.style.display === 'block';
  
  if (isZh) {
    zhContent.style.display = 'none';
    enContent.style.display = 'block';
    this.textContent = '🌐 中文 / English';
  } else {
    zhContent.style.display = 'block';
    enContent.style.display = 'none';
    this.textContent = '🌐 English / 中文';
  }
});
</script>
