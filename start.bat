@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. Lutfen https://nodejs.org adresinden Node.js LTS kurun.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo npm bulunamadi. Node.js kurulumunu kontrol edin.
  pause
  exit /b 1
)

node -e "const [a,b]=process.versions.node.split('.').map(Number); const ok=(a===20&&b>=19)||(a===22&&b>=12)||a>22; process.exit(ok?0:1)"
if errorlevel 1 (
  echo Node.js surumu uyumsuz. Gerekli: 20.19+ veya 22.12+ ^(ornek: Node.js 22 LTS^).
  node --version
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Bagimliliklar yukleniyor, lutfen bekleyin...
  call npm install
  if errorlevel 1 (
    echo npm install basarisiz oldu.
    pause
    exit /b 1
  )
)

echo.
echo   SOLARIS - 3B Gunes Sistemi baslatiliyor
echo   Adres: http://127.0.0.1:5173
echo   Kapatmak icin bu pencerede Ctrl+C kullanin.
echo.
call npm run dev -- --open
if errorlevel 1 (
  echo Sunucu baslatilamadi. 5173 portu kullanimda olabilir.
  pause
  exit /b 1
)
endlocal
