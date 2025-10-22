@echo off
chcp 65001 >nul
title MinIO链接转换工具

echo.
echo ==========================================
echo        MinIO链接转换工具启动器
echo ==========================================
echo.

echo 正在检查Node.js环境...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未检测到Node.js，请先安装Node.js
    echo 下载地址: https://nodejs.org/
    pause
    exit /b 1
)

echo ✓ Node.js环境正常

echo.
echo 正在检查依赖包...
if not exist "node_modules" (
    echo 首次运行，正在安装依赖包...
    npm install
    if %errorlevel% neq 0 (
        echo [错误] 依赖安装失败
        pause
        exit /b 1
    )
    echo ✓ 依赖包安装完成
) else (
    echo ✓ 依赖包已安装
)

echo.
echo 正在启动开发服务器...
echo 浏览器将自动打开 http://localhost:3000
echo.
echo 按 Ctrl+C 停止服务器
echo.

npm run dev

pause