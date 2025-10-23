#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
MinIO预签名URL生成服务 - Python Flask版本
用于为前端应用提供MinIO文件上传的预签名URL
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import requests
from datetime import datetime, timedelta
import hashlib
import hmac
import urllib.parse
import base64
from dataclasses import dataclass
from typing import Optional, Tuple, List, Dict
from urllib.parse import urlparse, quote

app = Flask(__name__)
CORS(app)  # 允许所有来源的跨域请求

# MinIO配置
@dataclass
class MinioConfig:
    endpoint: str = '192.168.2.251'
    port: int = 9000
    access_key: str = '9ECbRL6UVxpvCnp0wkU4'
    secret_key: str = '8SetlTBL1MGuYdZyfq2A9Ucsh0ffTjhs7Mp1cyQx'
    use_ssl: bool = False
    region: str = 'us-east-1'

# 从环境变量或使用默认配置
config = MinioConfig(
    endpoint=os.getenv('MINIO_ENDPOINT', '192.168.2.251'),
    port=int(os.getenv('MINIO_PORT', '9000')),
    access_key=os.getenv('MINIO_ACCESS_KEY', '9ECbRL6UVxpvCnp0wkU4'),
    secret_key=os.getenv('MINIO_SECRET_KEY', '8SetlTBL1MGuYdZyfq2A9Ucsh0ffTjhs7Mp1cyQx'),
    use_ssl=os.getenv('MINIO_USE_SSL', 'false').lower() == 'true',
    region=os.getenv('MINIO_REGION', 'us-east-1')
)

# 尝试导入MinIO SDK，如果失败则使用自定义实现
try:
    from minio import Minio as MinioSDK
    from minio.commonconfig import CopySource
    from minio.error import S3Error
    from datetime import timedelta
    MINIO_SDK_AVAILABLE = True
    print("MinIO SDK已加载，使用官方实现")
except ImportError:
    print("MinIO SDK未安装，使用自定义实现")
    MINIO_SDK_AVAILABLE = False

def _parse_endpoint(endpoint_str: str) -> Tuple[str, int, bool]:
    """将前端传来的 endpoint 解析为 host, port, use_ssl"""
    if not endpoint_str:
        return config.endpoint, config.port, config.use_ssl
    ep = endpoint_str.strip()
    # 允许传入 http(s)://host:port 或 host:port 或 host
    if ep.startswith('http://') or ep.startswith('https://'):
        p = urlparse(ep)
        host = p.hostname or config.endpoint
        port = p.port or (443 if p.scheme == 'https' else 80)
        use_ssl = p.scheme == 'https'
        return host, port, use_ssl
    # host[:port]
    if ':' in ep:
        host, port = ep.split(':', 1)
        try:
            port = int(port)
        except ValueError:
            port = config.port
        return host, port, config.use_ssl
    return ep, config.port, config.use_ssl


class MinIOClient:
    def __init__(self, config: MinioConfig):
        self.config = config
        self.base_url = f"{'https' if config.use_ssl else 'http'}://{config.endpoint}:{config.port}"

    def _create_canonical_request(self, method: str, bucket: str, object_name: str,
                               headers: dict, payload_hash: str) -> str:
        """创建规范请求"""
        # 规范URI
        canonical_uri = f"/{bucket}/{object_name}"

        # 规范查询字符串
        canonical_querystring = ""

        # 规范头部
        canonical_headers = ""
        signed_headers = ""

        for key in sorted(headers.keys()):
            lower_key = key.lower()
            canonical_headers += f"{lower_key}:{headers[key]}\n"
            if signed_headers:
                signed_headers += ";"
            signed_headers += lower_key

        # 规范请求
        canonical_request = f"{method}\n{canonical_uri}\n{canonical_querystring}\n{canonical_headers}\n{signed_headers}\n{payload_hash}"
        return canonical_request

    def _create_string_to_sign(self, canonical_request: str, timestamp: str) -> str:
        """创建待签名字符串"""
        date_stamp = timestamp[:8]
        credential_scope = f"{date_stamp}/{self.config.region}/s3/aws4_request"
        hash_sha256 = hashlib.sha256(canonical_request.encode('utf-8')).hexdigest()

        string_to_sign = f"AWS4-HMAC-SHA256\n{timestamp}\n{credential_scope}\n{hash_sha256}"
        return string_to_sign

    def _calculate_signature(self, string_to_sign: str, date_stamp: str) -> str:
        """计算签名"""
        # 计算派生密钥
        def sign(key: bytes, msg: str) -> bytes:
            return hmac.new(key, msg.encode('utf-8'), hashlib.sha256).digest()

        k_date = sign(f"AWS4{self.config.secret_key}".encode('utf-8'), date_stamp)
        k_region = sign(k_date, self.config.region)
        k_service = sign(k_region, "s3")
        k_signing = sign(k_service, "aws4_request")

        signature = hmac.new(k_signing, string_to_sign.encode('utf-8'), hashlib.sha256).hexdigest()
        return signature

    def generate_presigned_put_url(self, bucket: str, object_name: str,
                                 expires_in: int = 3600) -> str:
        """生成预签名PUT URL"""
        if MINIO_SDK_AVAILABLE:
            # 使用官方SDK生成预签名URL
            try:
                client = MinioSDK(
                    endpoint=f"{self.config.endpoint}:{self.config.port}",
                    access_key=self.config.access_key,
                    secret_key=self.config.secret_key,
                    secure=self.config.use_ssl,
                    region=self.config.region
                )
                url = client.presigned_put_object(
                    bucket,
                    object_name,
                    expires=timedelta(seconds=expires_in)
                )
                return url
            except Exception as e:
                print(f"SDK生成预签名URL失败: {e}")
                # 回退到自定义实现
                return self._generate_presigned_put_url_fallback(bucket, object_name, expires_in)
        else:
            # 使用自定义实现
            return self._generate_presigned_put_url_fallback(bucket, object_name, expires_in)

    def _generate_presigned_put_url_fallback(self, bucket: str, object_name: str,
                                      expires_in: int = 3600) -> str:
        """自定义预签名URL生成实现（回退方案）"""
        # 当前时间戳
        now = datetime.utcnow()
        amz_date = now.strftime('%Y%m%dT%H%M%SZ')
        date_stamp = now.strftime('%Y%m%d')

        # 仅签名 host 头，避免与客户端Header不一致
        host = f"{self.config.endpoint}:{self.config.port}"
        canonical_uri = f"/{quote(bucket)}/{quote(object_name)}"
        canonical_headers = f"host:{host}\n"
        signed_headers = "host"
        payload_hash = 'UNSIGNED-PAYLOAD'

        # 规范查询字符串（注意参数需按字典序）
        query_kv = {
            'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
            'X-Amz-Credential': f"{self.config.access_key}/{date_stamp}/{self.config.region}/s3/aws4_request",
            'X-Amz-Date': amz_date,
            'X-Amz-Expires': str(expires_in),
            'X-Amz-SignedHeaders': signed_headers
        }
        canonical_querystring = "&".join([f"{k}={urllib.parse.quote(str(v), safe='')}" for k, v in sorted(query_kv.items())])

        canonical_request = f"PUT\n{canonical_uri}\n{canonical_querystring}\n{canonical_headers}\n{signed_headers}\n{payload_hash}"
        string_to_sign = self._create_string_to_sign(canonical_request, amz_date)
        signature = self._calculate_signature(string_to_sign, date_stamp)

        url = f"{self.base_url}{canonical_uri}?{canonical_querystring}&X-Amz-Signature={signature}"
        return url

    def test_connection(self) -> bool:
        """测试MinIO连接"""
        try:
            # 简单的健康检查
            response = requests.get(f"{self.base_url}/minio/health/live", timeout=5)
            return response.status_code == 200
        except:
            return False

def _build_client_from_payload(payload: dict) -> MinIOClient:
    """根据请求载荷构建一个临时的 MinIOClient（允许动态覆盖配置）"""
    endpoint = payload.get('endpoint') or payload.get('endPoint')
    access_key = payload.get('accessKey') or config.access_key
    secret_key = payload.get('secretKey') or config.secret_key
    region = payload.get('region') or config.region

    host, port, use_ssl = _parse_endpoint(endpoint) if endpoint else (config.endpoint, config.port, config.use_ssl)

    cfg = MinioConfig(
        endpoint=host,
        port=port,
        access_key=access_key,
        secret_key=secret_key,
        use_ssl=use_ssl,
        region=region
    )
    return MinIOClient(cfg)

def _build_sdk_client_from_payload(payload: Optional[dict] = None):
    """根据请求载荷或默认配置构建 MinIO SDK 客户端"""
    if not MINIO_SDK_AVAILABLE:
        raise RuntimeError('MinIO SDK 不可用')

    if payload:
        endpoint = payload.get('endpoint') or payload.get('endPoint')
        access_key = payload.get('accessKey') or config.access_key
        secret_key = payload.get('secretKey') or config.secret_key
        region = payload.get('region') or config.region
        host, port, use_ssl = _parse_endpoint(endpoint) if endpoint else (config.endpoint, config.port, config.use_ssl)
        return MinioSDK(
            endpoint=f"{host}:{port}",
            access_key=access_key,
            secret_key=secret_key,
            secure=use_ssl,
            region=region
        )
    return MinioSDK(
        endpoint=f"{config.endpoint}:{config.port}",
        access_key=config.access_key,
        secret_key=config.secret_key,
        secure=config.use_ssl,
        region=config.region
    )

# 回收站配置
RECYCLE_BIN_ENABLED = os.getenv('RECYCLE_BIN_ENABLED', 'false').lower() == 'true'
RECYCLE_BIN_PREFIX = os.getenv('RECYCLE_BIN_PREFIX', 'recycle-bin')

def _payload():
    if request.method in ('POST', 'PATCH', 'DELETE'):
        return request.get_json(silent=True) or {}
    return request.args.to_dict() if request.args else {}

# 默认客户端（使用环境变量/默认值）
minio_client = MinIOClient(config)

@app.route('/health')
def health_check():
    """健康检查"""
    return jsonify({
        'status': 'ok',
        'timestamp': datetime.now().isoformat(),
        'minio_config': {
            'endpoint': config.endpoint,
            'port': config.port,
            'use_ssl': config.use_ssl
        }
    })

@app.route('/test-connection', methods=['GET', 'POST'])
def test_connection():
    """测试MinIO连接"""
    try:
        payload = {}
        if request.method == 'POST':
            payload = request.get_json(silent=True) or {}
        client = _build_client_from_payload(payload) if payload else minio_client

        if client.test_connection():
            return jsonify({
                'success': True,
                'message': 'MinIO连接成功'
            })
        else:
            return jsonify({
                'success': False,
                'message': 'MinIO连接失败'
            }), 500
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'连接测试失败: {str(e)}'
        }), 500

@app.route('/presigned-url', methods=['GET', 'POST'])
def generate_presigned_url():
    """生成预签名PUT URL"""
    try:
        data = {}
        if request.method == 'POST':
            data = request.get_json(silent=True) or {}
            bucket = data.get('bucket')
            object_name = data.get('objectName') or data.get('object')
            expires_in = int(data.get('expires', 3600))
        else:
            bucket = request.args.get('bucket')
            object_name = request.args.get('objectName')
            expires_in = int(request.args.get('expires', 3600))

        if not bucket or not object_name:
            return jsonify({
                'error': '缺少必需参数: bucket 和 objectName'
            }), 400

        # 根据请求构建客户端（允许动态覆盖）
        client = _build_client_from_payload(data) if data else minio_client

        # 生成预签名URL
        url = client.generate_presigned_put_url(bucket, object_name, expires_in)

        return jsonify({
            'success': True,
            'url': url,
            'bucket': bucket,
            'objectName': object_name,
            'expiresIn': expires_in
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': '生成预签名URL失败',
            'message': str(e)
        }), 500

@app.route('/check-object/<path:bucket_and_object>')
def check_object(bucket_and_object):
    """检查对象是否存在"""
    try:
        # 解析路径: bucket/objectName
        parts = bucket_and_object.split('/', 1)
        if len(parts) != 2:
            return jsonify({
                'error': '路径格式错误，应为: bucket/objectName'
            }), 400

        bucket, object_name = parts

        # 构建对象URL
        url = f"{minio_client.base_url}/{bucket}/{object_name}"

        # 使用HEAD请求检查对象是否存在
        response = requests.head(url, timeout=10)

        if response.status_code == 200:
            return jsonify({
                'success': True,
                'exists': True,
                'size': int(response.headers.get('content-length', 0)),
                'lastModified': response.headers.get('last-modified'),
                'etag': response.headers.get('etag', '').strip('"')
            })
        else:
            return jsonify({
                'success': True,
                'exists': False,
                'status': response.status_code
            })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': '检查对象失败',
            'message': str(e)
        }), 500

# 对象列表
@app.route('/objects/<bucket>', methods=['GET', 'POST'])
def list_objects(bucket):
    try:
        if not MINIO_SDK_AVAILABLE:
            return jsonify({'success': False, 'message': 'MinIO SDK未安装，无法列举对象'}), 500
        data = _payload()
        prefix = data.get('prefix') or ''
        limit = int(data.get('maxKeys', 100))
        start_after = data.get('startAfter') or None
        recursive = str(data.get('recursive', 'true')).lower() == 'true'

        client = _build_sdk_client_from_payload(data)
        objs_iter = client.list_objects(bucket, prefix=prefix or None, recursive=recursive, start_after=start_after)
        objects = []
        for obj in objs_iter:
            if len(objects) >= limit:
                break
            objects.append({
                'key': obj.object_name,
                'size': getattr(obj, 'size', 0),
                'etag': getattr(obj, 'etag', ''),
                'lastModified': getattr(obj, 'last_modified', None).isoformat() if getattr(obj, 'last_modified', None) else None
            })

        return jsonify({'success': True, 'objects': objects, 'isTruncated': False})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# 获取对象元数据
@app.route('/objects/<bucket>/meta', methods=['GET', 'POST'])
def get_object_meta(bucket):
    try:
        if not MINIO_SDK_AVAILABLE:
            return jsonify({'success': False, 'message': 'MinIO SDK未安装，无法获取元数据'}), 500
        data = _payload()
        key = data.get('key')
        version_id = data.get('versionId')
        if not key:
            return jsonify({'error': '缺少参数 key'}), 400
        client = _build_sdk_client_from_payload(data)
        try:
            stat = client.stat_object(bucket, key, version_id=version_id)
        except Exception as se:
            code = getattr(se, 'code', '')
            status = 404 if code in ('NoSuchKey', 'NoSuchVersion', 'NoSuchObject') else 500
            return jsonify({'success': False, 'message': str(se), 'code': code}), status
        meta = {
            'key': key,
            'size': getattr(stat, 'size', 0),
            'etag': getattr(stat, 'etag', ''),
            'lastModified': getattr(stat, 'last_modified', None).isoformat() if getattr(stat, 'last_modified', None) else None,
            'contentType': getattr(stat, 'content_type', None),
            'userMetadata': getattr(stat, 'metadata', {})
        }
        return jsonify({'success': True, 'meta': meta})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# 生成对象读取预签名URL
@app.route('/objects/<bucket>/url', methods=['GET', 'POST'])
def get_object_url(bucket):
    try:
        if not MINIO_SDK_AVAILABLE:
            return jsonify({'success': False, 'message': 'MinIO SDK未安装，无法生成URL'}), 500
        data = _payload()
        key = data.get('key')
        version_id = data.get('versionId')
        disposition = data.get('disposition', 'inline')
        expires = int(data.get('expires') or data.get('expiresSec') or 300)
        if not key:
            return jsonify({'error': '缺少参数 key'}), 400
        client = _build_sdk_client_from_payload(data)
        headers = {'response-content-disposition': f"{disposition}; filename*=UTF-8''{urllib.parse.quote(key)}"}
        url = client.presigned_get_object(bucket, key, expires=timedelta(seconds=expires), response_headers=headers, version_id=version_id)
        return jsonify({'success': True, 'url': url})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# 移动/重命名
@app.route('/objects/<bucket>/move', methods=['POST'])
def move_object(bucket):
    try:
        if not MINIO_SDK_AVAILABLE:
            return jsonify({'success': False, 'message': 'MinIO SDK未安装，无法移动对象'}), 500
        data = _payload()
        src_bucket = data.get('srcBucket') or bucket
        src_key = data.get('srcKey')
        dst_key = data.get('dstKey')
        version_id = data.get('versionId')
        if not src_key or not dst_key:
            return jsonify({'error': '缺少参数 srcKey 或 dstKey'}), 400
        client = _build_sdk_client_from_payload(data)
        client.copy_object(bucket, dst_key, CopySource(src_bucket, src_key, version_id=version_id))
        client.remove_object(src_bucket, src_key, version_id=version_id)
        return jsonify({'success': True, 'newKey': dst_key})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# 更新元数据（覆盖）
@app.route('/objects/<bucket>/meta', methods=['PATCH'])
def update_object_meta(bucket):
    try:
        if not MINIO_SDK_AVAILABLE:
            return jsonify({'success': False, 'message': 'MinIO SDK未安装，无法更新元数据'}), 500
        data = _payload()
        key = data.get('key')
        content_type = data.get('contentType')
        user_meta: Dict[str, str] = data.get('userMetadata') or {}
        if not key:
            return jsonify({'error': '缺少参数 key'}), 400
        client = _build_sdk_client_from_payload(data)
        # 规范化元数据键：自定义键统一加 x-amz-meta- 前缀；保留 Content-Type
        metadata: Dict[str, str] = {}
        for k, v in (user_meta or {}).items():
            if v is None:
                continue
            vs = str(v)
            lk = str(k).lower()
            if lk.startswith('x-amz-meta-'):
                metadata[k] = vs
            else:
                metadata[f'x-amz-meta-{k}'] = vs
        if content_type:
            metadata['Content-Type'] = content_type
        # 通过自拷贝替换元数据
        client.copy_object(bucket, key, CopySource(bucket, key), metadata=metadata, metadata_directive='REPLACE')
        return jsonify({'success': True})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

def _make_recycle_key(original_key: str) -> str:
    ts = datetime.utcnow().strftime('%Y%m%dT%H%M%SZ')
    base = original_key.strip('/')
    return f"{RECYCLE_BIN_PREFIX}/{ts}/{base}"

def _soft_delete(client, bucket: str, key: str) -> None:
    recycle_key = _make_recycle_key(key)
    metadata = {
        'original-key': key,
        'deleted-at': datetime.utcnow().isoformat() + 'Z'
    }
    client.copy_object(bucket, recycle_key, CopySource(bucket, key), metadata=metadata, metadata_directive='REPLACE')
    client.remove_object(bucket, key)

# 删除对象（支持软删除）
@app.route('/objects/<bucket>', methods=['DELETE'])
def delete_objects(bucket):
    try:
        if not MINIO_SDK_AVAILABLE:
            return jsonify({'success': False, 'message': 'MinIO SDK未安装，无法删除对象'}), 500
        data = _payload()
        items: List[Dict[str, str]] = data.get('keys') or []
        permanent = str(data.get('permanent', request.args.get('permanent', 'true'))).lower() == 'true'
        if not items:
            return jsonify({'error': '缺少参数 keys'}), 400
        client = _build_sdk_client_from_payload(data)
        deleted, errors = [], []
        for it in items:
            key = it.get('key')
            version_id = it.get('versionId')
            if not key:
                continue
            try:
                if permanent or not RECYCLE_BIN_ENABLED:
                    client.remove_object(bucket, key, version_id=version_id)
                else:
                    _soft_delete(client, bucket, key)
                deleted.append({'key': key, 'versionId': version_id})
            except Exception as e:
                errors.append({'key': key, 'versionId': version_id, 'message': str(e)})
        return jsonify({'success': True, 'deleted': deleted, 'errors': errors})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# 列举版本
@app.route('/objects/<bucket>/versions', methods=['GET', 'POST'])
def list_object_versions(bucket):
    try:
        if not MINIO_SDK_AVAILABLE:
            return jsonify({'success': False, 'message': 'MinIO SDK未安装，无法列举版本'}), 500
        data = _payload()
        prefix = data.get('prefix') or ''
        limit = int(data.get('maxKeys', 100))
        client = _build_sdk_client_from_payload(data)
        objs_iter = client.list_objects(bucket, prefix=prefix or None, recursive=True, include_version=True)
        versions = []
        for obj in objs_iter:
            if len(versions) >= limit:
                break
            versions.append({
                'key': obj.object_name,
                'versionId': getattr(obj, 'version_id', None),
                'isLatest': getattr(obj, 'is_latest', False),
                'lastModified': getattr(obj, 'last_modified', None).isoformat() if getattr(obj, 'last_modified', None) else None,
                'size': getattr(obj, 'size', 0)
            })
        return jsonify({'success': True, 'versions': versions, 'isTruncated': False})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# 回收站：列举
@app.route('/recycle/<bucket>', methods=['GET', 'POST'])
def list_recycle(bucket):
    try:
        if not MINIO_SDK_AVAILABLE:
            return jsonify({'success': False, 'message': 'MinIO SDK未安装，无法列举回收站'}), 500
        if not RECYCLE_BIN_ENABLED:
            return jsonify({'success': False, 'message': '回收站未启用'}), 400
        data = _payload()
        prefix = data.get('prefix') or ''
        limit = int(data.get('maxKeys', 100))
        client = _build_sdk_client_from_payload(data)
        objs_iter = client.list_objects(bucket, prefix=f"{RECYCLE_BIN_PREFIX}/{prefix}" if prefix else RECYCLE_BIN_PREFIX, recursive=True)
        items = []
        for obj in objs_iter:
            if len(items) >= limit:
                break
            items.append({
                'key': obj.object_name,
                'size': getattr(obj, 'size', 0),
                'etag': getattr(obj, 'etag', ''),
                'lastModified': getattr(obj, 'last_modified', None).isoformat() if getattr(obj, 'last_modified', None) else None
            })
        return jsonify({'success': True, 'objects': items})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# 回收站：恢复
@app.route('/recycle/<bucket>/restore', methods=['POST'])
def restore_from_recycle(bucket):
    try:
        if not MINIO_SDK_AVAILABLE:
            return jsonify({'success': False, 'message': 'MinIO SDK未安装，无法恢复'}), 500
        if not RECYCLE_BIN_ENABLED:
            return jsonify({'success': False, 'message': '回收站未启用'}), 400
        data = _payload()
        recycle_key = data.get('recycleKey')
        target_key = data.get('targetKey')
        if not recycle_key:
            return jsonify({'error': '缺少参数 recycleKey'}), 400
        client = _build_sdk_client_from_payload(data)
        stat = client.stat_object(bucket, recycle_key)
        meta = getattr(stat, 'metadata', {}) or {}
        original_key = target_key or meta.get('x-amz-meta-original-key') or meta.get('original-key')
        if not original_key:
            # 回退：去掉回收站前缀恢复
            original_key = recycle_key.split('/', 2)[-1]
        client.copy_object(bucket, original_key, CopySource(bucket, recycle_key))
        client.remove_object(bucket, recycle_key)
        return jsonify({'success': True, 'restoredKey': original_key})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# 回收站：永久删除
@app.route('/recycle/<bucket>', methods=['DELETE'])
def purge_recycle(bucket):
    try:
        if not MINIO_SDK_AVAILABLE:
            return jsonify({'success': False, 'message': 'MinIO SDK未安装，无法删除'}), 500
        if not RECYCLE_BIN_ENABLED:
            return jsonify({'success': False, 'message': '回收站未启用'}), 400
        data = _payload()
        items: List[str] = data.get('keys') or []
        client = _build_sdk_client_from_payload(data)
        deleted, errors = [], []
        for key in items:
            try:
                client.remove_object(bucket, key)
                deleted.append({'key': key})
            except Exception as e:
                errors.append({'key': key, 'message': str(e)})
        return jsonify({'success': True, 'deleted': deleted, 'errors': errors})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.errorhandler(404)
def not_found(error):
    """404错误处理"""
    return jsonify({
        'error': '接口不存在',
        'path': request.path,
        'method': request.method
    }), 404

@app.errorhandler(500)
def internal_error(error):
    """500错误处理"""
    return jsonify({
        'error': '服务器内部错误',
        'message': '请稍后重试'
    }), 500

if __name__ == '__main__':
    print("MinIO预签名URL服务启动中...")
    print(f"服务地址: http://localhost:5000")
    print(f"MinIO服务: {config.endpoint}:{config.port}")
    print(f"SSL: {'启用' if config.use_ssl else '禁用'}")
    print("\n支持的路由:")
    print("  GET /health - 健康检查")
    print("  GET /test-connection - 测试MinIO连接")
    print("  GET /presigned-url?bucket=xxx&objectName=xxx - 生成预签名URL")
    print("  GET /check-object/bucket/objectName - 检查对象是否存在")
    print("  GET /objects/<bucket>?prefix= - 列举对象")
    print("  GET /objects/<bucket>/meta?key= - 获取对象元数据")
    print("  GET /objects/<bucket>/url?key= - 对象读取URL")
    print("  POST /objects/<bucket>/move - 移动/重命名")
    print("  PATCH /objects/<bucket>/meta - 更新元数据")
    print("  DELETE /objects/<bucket> - 删除(默认永久删除)")
    print("  GET /objects/<bucket>/versions - 列举版本")
    if RECYCLE_BIN_ENABLED:
        print("  GET /recycle/<bucket> - 回收站列表")
        print("  POST /recycle/<bucket>/restore - 回收站恢复")
        print("  DELETE /recycle/<bucket> - 回收站永久删除")
    print("\n按 Ctrl+C 停止服务")

    app.run(host='0.0.0.0', port=5000, debug=True)