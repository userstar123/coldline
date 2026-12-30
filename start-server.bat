@echo off
chcp 65001 >nul
title 算力冷线 · 本地预览
cd /d "%~dp0"

set "NODE_EXE="
where node >nul 2>&1 && set "NODE_EXE=node"
if not defined NODE_EXE (
  if exist "C:\Users\DELL\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe" (
    set "NODE_EXE=C:\Users\DELL\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
  )
)
if not defined NODE_EXE (
  echo 没找到 node，请安装 Node.js 或把 node 加入 PATH。
  pause
  exit /b 1
)

echo.
echo  启动 算力冷线 本地预览...
echo  电脑用下面打印的 127.0.0.1 地址打开。
echo  手机换 WiFi 也能打开：再双击 start-tunnel.bat 生成公网地址。
echo.
"%NODE_EXE%" scripts\server.js 8125
pause
