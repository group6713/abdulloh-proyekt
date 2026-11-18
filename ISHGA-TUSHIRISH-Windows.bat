@echo off
chcp 65001 >nul
title CORNICE DECOR STORE
cd /d "%~dp0"

echo.
echo  ===============================================
echo     CORNICE DECOR STORE - ishga tushirilmoqda
echo  ===============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo  [X] Node.js topilmadi.
  echo      https://nodejs.org saytidan "LTS" versiyani o'rnating,
  echo      kompyuterni qayta yoqing va bu faylni yana ishga tushiring.
  start "" https://nodejs.org
  pause
  exit /b 1
)

node -e "const fs=require('fs');for(const d of ['server','client']){const p=require('./'+d+'/package.json');for(const k of Object.keys({...p.dependencies,...p.devDependencies}))fs.accessSync(d+'/node_modules/'+k+'/package.json')}" 2>nul
if errorlevel 1 (
  echo  [1/2] Kerakli paketlar o'rnatilmoqda - birinchi marta bir necha daqiqa oladi...
  call npm run install:all
  if errorlevel 1 goto error
)

if not exist "client\dist\index.html" (
  echo  [2/2] Sayt yig'ilmoqda...
  call npm run build --prefix client
  if errorlevel 1 goto error
)

echo.
echo  Server ishga tushmoqda. Tayyor bo'lgach Google Chrome o'zi ochiladi.
echo  Bu oynani YOPMANG - yopilsa sayt ham to'xtaydi.
echo.
set OPEN_BROWSER=1
call npm start
pause
exit /b 0

:error
echo.
echo  [X] Xatolik yuz berdi. Yuqoridagi xabarni nusxalab yuboring.
pause
exit /b 1
