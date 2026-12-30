@echo off
chcp 65001 >nul
title 算力冷线 · 公网隧道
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
echo  启动公网隧道（serveo.net）...
echo  等它打印出 https://xxx.serveousercontent.com 地址后，
echo  把这个地址发到手机，任何网络都能打开。
echo.
"%NODE_EXE%" scripts\tunnel.js 8125
pause
