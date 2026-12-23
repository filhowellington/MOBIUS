@echo off
setlocal
cd /d "%~dp0"
if exist "runtime\node.exe" (
  "runtime\node.exe" "server.mjs" --open %*
) else (
  node "server.mjs" --open %*
)
if errorlevel 1 (
  echo.
  echo Confira a mensagem acima. As instrucoes de inicializacao estao no README.md.
  pause
  exit /b 1
)
