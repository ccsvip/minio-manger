@echo off
chcp 65001 >nul
title MinIO链接转换工具 - 完整启动

echo.
echo ==========================================
echo    MinIO链接转换工具 - 完整启动
echo ==========================================
echo.

echo [1/3] 检查Python环境...
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未检测到Python，请先安装Python
    pause
    exit /b 1
)
echo ✓ Python环境正常

echo.
echo [2/3] 检查Python依赖...
python -c "import flask, minio" >nul 2>&1
if %errorlevel% neq 0 (
    echo 正在安装Python依赖...
    pip install -r requirements.txt
    if %errorlevel% neq 0 (
        echo [错误] Python依赖安装失败
        pause
        exit /b 1
    )
)
echo ✓ Python依赖正常

echo.
echo [3/3] 检查Node.js环境...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未检测到Node.js，请先安装Node.js
    pause
    exit /b 1
)
echo ✓ Node.js环境正常

echo.
echo 正在启动后端服务...
start "MinIO后端服务" cmd /k "python server.py"

echo 等待后端服务启动...
timeout /t 3 /nobreak >nul

echo.
echo 正在启动前端开发服务器...
echo 浏览器将自动打开 http://localhost:3001
echo.
echo 后端API地址: http://localhost:5000
echo 前端应用地址: http://localhost:3001
echo.
echo 按 Ctrl+C 停止前端服务器
echo.

npm run dev

pause