# MinIO链接转换工具

一个基于Vue3的MinIO文件上传和链接转换工具，支持批量上传文件到MinIO服务器，并生成Markdown格式的链接。

## 功能特性

- 🚀 **多服务器支持**：支持配置2台MinIO服务器
- 📁 **批量上传**：支持拖拽多文件上传，实时显示上传进度
- 🔗 **链接生成**：自动生成文件访问链接
- 📝 **Markdown格式**：支持生成Markdown格式的链接，图片自动生成 `![filename](url)` 格式
- 🔒 **安全存储**：密钥信息加密存储在浏览器本地
- 📊 **历史记录**：保存上传历史，支持查看和管理
- 🎨 **美观界面**：基于Element Plus的现代化界面

## 技术栈

- Vue 3 + Composition API
- Element Plus UI组件库
- Pinia状态管理
- MinIO JavaScript SDK
- Vite构建工具

## 快速开始

### 1. 安装依赖

```bash
npm install
```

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