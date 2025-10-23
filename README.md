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

### 2. 启动开发服务器

```bash
npm run dev
```

### 3. 构建生产版本

```bash
npm run build
```

## 使用说明

### 配置MinIO服务器

1. 在"MinIO服务器配置"区域填写服务器信息：
   - **服务器名称**：自定义名称
   - **MinIO地址**：完整的MinIO服务地址，如 `http://localhost:9000`
   - **桶名称**：已创建的存储桶名称
   - **AccessKey**：MinIO访问密钥
   - **SecretKey**：MinIO秘密密钥

2. 点击"测试连接"验证配置是否正确

3. 支持配置导入导出，方便备份和迁移

### 上传文件

1. 在"文件上传"区域：
   - 拖拽文件到上传区域，或点击选择文件
   - 支持多文件同时上传
   - 可设置最大文件大小和并发数

2. 点击"开始上传"进行批量上传
   - 实时显示每个文件的上传进度
   - 上传完成后自动保存到历史记录

### 生成链接

1. 在"链接结果"区域查看上传的文件链接：
   - 支持单个链接复制
   - 支持批量复制所有链接
   - 支持复制Markdown格式链接
   - 图片文件支持预览功能

2. 在"Markdown格式输出"区域：
   - 自定义生成选项（标题、文件大小、分组等）
   - 实时预览Markdown效果
   - 支持快速模板（图片画廊、文件列表等）
   - 可下载生成的Markdown文件

## 安全特性

- 密钥信息使用AES加密存储在浏览器本地
- 支持配置导入导出，便于安全管理
- 建议定期更换MinIO密钥
- 不要在不安全的设备上保存密钥信息

## 项目结构

```
change_minio_link/
├── src/
│   ├── components/           # Vue组件
│   │   ├── ServerConfig.vue  # 服务器配置组件
│   │   ├── FileUpload.vue    # 文件上传组件
│   │   ├── LinkResult.vue    # 链接结果组件
│   │   └── MarkdownOutput.vue # Markdown输出组件
│   ├── stores/               # Pinia状态管理
│   │   └── configStore.js    # 配置和历史管理
│   ├── utils/                # 工具函数
│   │   ├── minio.js          # MinIO操作工具
│   │   ├── storage.js        # 本地存储工具
│   │   └── format.js         # 格式化工具
│   ├── views/                # 页面视图
│   │   └── Home.vue          # 主页面
│   ├── App.vue               # 根组件
│   └── main.js               # 应用入口
├── public/
│   └── config.json           # 配置文件模板
├── package.json
├── vite.config.js
└── README.md
```

## 配置说明

### MinIO服务器配置示例

```json
{
  "servers": [
    {
      "id": 1,
      "name": "MinIO服务器1",
      "endpoint": "http://localhost:9000",
      "bucket": "my-bucket",
      "accessKey": "your-access-key",
      "secretKey": "your-secret-key"
    }
  ]
}
```

### Markdown生成选项

- **包含标题**：是否在Markdown中添加标题
- **包含文件大小**：是否显示文件大小信息
- **按类型分组**：是否按文件类型分组显示
- **链接格式**：支持带图标、纯文本、仅文件名三种格式

## 常见问题

### Q: 上传失败怎么办？

A: 请检查以下几点：
1. MinIO服务器配置是否正确
2. 存储桶是否存在且有写入权限
3. 网络连接是否正常
4. 文件大小是否超过限制

### Q: 如何批量管理上传的文件？

A:
1. 在链接结果区域可以查看所有上传的文件
2. 支持批量复制链接和Markdown格式
3. 可以删除不需要的文件（需要MinIO删除权限）

### Q: 配置信息存储在哪里？

A: 所有配置信息都加密存储在浏览器的localStorage中，不会上传到服务器。

## 开发说明

### 环境要求

- Node.js >= 16
- npm >= 7

### 开发命令

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 预览构建结果
npm run preview
```

### 依赖包说明

- `vue`: Vue 3框架
- `element-plus`: UI组件库
- `pinia`: 状态管理
- `minio`: MinIO JavaScript SDK
- `crypto-js`: 加密工具
- `marked`: Markdown渲染

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request来改进这个项目。