@echo off
chcp 65001 >nul
title 放行 算力冷线 8125 端口
net session >nul 2>&1
if %errorlevel% neq 0 (
  echo 需要管理员权限：请右键本文件 - 以管理员身份运行
  pause
  exit /b 1
)
netsh advfirewall firewall delete rule name="算力冷线 8125" >nul 2>&1
netsh advfirewall firewall add rule name="算力冷线 8125" dir=in action=allow protocol=TCP localport=8125 profile=private,public
echo.
echo  已放行 TCP 8125 端口（专用/公用网络）。
echo  如果手机仍打不开，请确认手机和电脑在同一个 WiFi。
pause
