@echo off
cd /d "%~dp0"
echo Iniciando el proxy de MUM...
start "Proxy MUM" /min cmd /c "node --env-file=.env.server server\mum-proxy.js"
timeout /t 4 /nobreak >nul
echo Probando la API (si Render estaba dormido puede tardar hasta 1 minuto)...
node scripts\diagnostico-api.mjs > diagnostico-salida.txt 2>&1
taskkill /fi "WINDOWTITLE eq Proxy MUM*" /t /f >nul 2>&1
echo.
echo Listo. Resultado guardado en diagnostico-salida.txt
echo Ya puedes cerrar esta ventana y avisarle a Claude.
pause
