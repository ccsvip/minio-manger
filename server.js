// MinIO预签名URL生成服务
const express = require('express')
const cors = require('cors')
const Minio = require('minio')

const app = express()
const PORT = 8080

// 中间件
app.use(cors())
app.use(express.json())

// 从环境变量或默认配置获取MinIO配置
const minioConfig = {
  endPoint: process.env.MINIO_ENDPOINT || '192.168.2.251',
  port: parseInt(process.env.MINIO_PORT) || 9000,
  useSSL: process.env.MINIO_USE_SSL === 'true',
  accessKey: process.env.MINIO_ACCESS_KEY || '9ECbRL6UVxpvCnp0wkU4',
  secretKey: process.env.MINIO_SECRET_KEY || '8SetlTBL1MGuYdZyfq2A9Ucsh0ffTjhs7Mp1cyQx'
}

// 创建MinIO客户端
const minioClient = new Minio.Client(minioConfig)

// 检查存储桶是否存在，不存在则创建
async function ensureBucketExists(bucketName) {
  try {
    const exists = await minioClient.bucketExists(bucketName)
    if (!exists) {
      await minioClient.makeBucket(bucketName, 'us-east-1')
      console.log(`存储桶 ${bucketName} 创建成功`)

      // 设置存储桶为公开读取
      const policy = {
        Version: '2012-10-17',
        Statement: [
          {
            Effect: 'Allow',
            Principal: { AWS: ['*'] },
            Action: ['s3:GetObject'],
            Resource: [`arn:aws:s3:::${bucketName}/*`]
          }
        ]
      }

      await minioClient.setBucketPolicy(bucketName, JSON.stringify(policy))
      console.log(`存储桶 ${bucketName} 策略设置成功`)
    }
  } catch (error) {
    console.error('存储桶操作失败:', error)
    throw error
  }
}

// 生成预签名PUT URL
app.get('/presigned-url', async (req, res) => {
  try {
    const { bucket, objectName, expiry = 3600 } = req.query

    if (!bucket || !objectName) {
      return res.status(400).json({
        error: '缺少必需参数: bucket 和 objectName'
      })
    }

    // 确保存储桶存在
    await ensureBucketExists(bucket)

    // 生成预签名URL
    const url = await minioClient.presignedPutObject(bucket, objectName, parseInt(expiry))

    res.json({
      success: true,
      url: url,
      bucket: bucket,
      objectName: objectName
    })

  } catch (error) {
    console.error('生成预签名URL失败:', error)
    res.status(500).json({
      error: '生成预签名URL失败',
      message: error.message
    })
  }
})

// 测试MinIO连接
app.get('/test-connection', async (req, res) => {
  try {
    const buckets = await minioClient.listBuckets()
    res.json({
      success: true,
      message: 'MinIO连接成功',
      buckets: buckets.map(b => b.name)
    })
  } catch (error) {
    console.error('MinIO连接失败:', error)
    res.status(500).json({
      error: 'MinIO连接失败',
      message: error.message
    })
  }
})

// 获取存储桶列表
app.get('/buckets', async (req, res) => {
  try {
    const buckets = await minioClient.listBuckets()
    res.json({
      success: true,
      buckets: buckets
    })
  } catch (error) {
    console.error('获取存储桶列表失败:', error)
    res.status(500).json({
      error: '获取存储桶列表失败',
      message: error.message
    })
  }
})

// 检查对象是否存在
app.get('/check-object/:bucket/:objectName(*)', async (req, res) => {
  try {
    const { bucket, objectName } = req.params

    const stat = await minioClient.statObject(bucket, objectName)
    res.json({
      success: true,
      exists: true,
      size: stat.size,
      lastModified: stat.lastModified,
      etag: stat.etag
    })
  } catch (error) {
    if (error.code === 'NoSuchKey') {
      res.json({
        success: true,
        exists: false
      })
    } else {
      console.error('检查对象失败:', error)
      res.status(500).json({
        error: '检查对象失败',
        message: error.message
      })
    }
  }
})

// 健康检查
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString()
  })
})

// 错误处理中间件
app.use((error, req, res, next) => {
  console.error('服务器错误:', error)
  res.status(500).json({
    error: '服务器内部错误',
    message: process.env.NODE_ENV === 'development' ? error.message : '请稍后重试'
  })
})

// 404处理
app.use((req, res) => {
  res.status(404).json({
    error: '接口不存在',
    path: req.path
  })
})

// 启动服务器
app.listen(PORT, () => {
  console.log(`MinIO预签名URL服务启动成功!`)
  console.log(`服务地址: http://localhost:${PORT}`)
  console.log(`MinIO配置: ${minioConfig.useSSL ? 'https://' : 'http://'}${minioConfig.endPoint}:${minioConfig.port}`)
  console.log(`支持的路由:`)
  console.log(`  GET /presigned-url?bucket=xxx&objectName=xxx`)
  console.log(`  GET /test-connection`)
  console.log(`  GET /buckets`)
  console.log(`  GET /check-object/:bucket/:objectName`)
  console.log(`  GET /health`)
})

module.exports = app