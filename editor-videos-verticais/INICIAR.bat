@echo off
setlocal EnableExtensions DisableDelayedExpansion
rem Sem acentos aqui de proposito: o Prompt de Comando antigo se perde com eles.
chcp 65001 >nul 2>&1
title Editor de videos verticais
cd /d "%~dp0"
if not exist "programa\servidor.mjs" if exist "package.json" goto :semprograma
if not exist "programa\servidor.mjs" goto :semprograma
echo.
echo  Esta pasta tem so o codigo-fonte. Use o ZIP pronto para usar ou, com o Node.js instalado,
echo  rode nesta pasta: npm install  e depois  npm run build
goto :parar

:semextrair
set "NODE="
if exist "programas\node\node.exe" set "NODE=%~dp0programas\node\node.exe"
if not defined NODE call :procurar
if not defined NODE call :baixar
if not defined NODE goto :semnode
"%NODE%" "programa\preparar.mjs"
if errorlevel 1 goto :parar
"%NODE%" "programa\servidor.mjs" %*
if errorlevel 1 goto :parar
exit /b 0

:procurar
for /f "delims=" %%N in ('where node 2^>nul') do if not defined NODE set "NODE=%%N"
if not defined NODE exit /b 0
"%NODE%" -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(process.arch!=='ia32'&&(a>20||(a===20&&b>=11))?0:1)" >nul 2>&1
if errorlevel 1 set "NODE="
exit /b 0

:baixar
powershell -NoProfile -ExecutionPolicy Bypass -File "programa\baixar-node.ps1"
if exist "programas\node\node.exe" set "NODE=%~dp0programas\node\node.exe"
exit /b 0

:semextrair
echo.
echo  Primeiro extraia o ZIP: clique nele com o botao direito e escolha "Extrair tudo".
echo  Depois abra o INICIAR.bat de dentro da pasta extraida.
goto :parar

:semnode
echo.
echo  Nao consegui baixar o Node.js, que faz o editor funcionar.
echo  Confira a internet e abra este arquivo de novo.
echo  Se preferir, instale a versao LTS em https://nodejs.org e tente outra vez.

:parar
echo.
echo  Esta janela pode ser fechada.
pause >nul
exit /b 1
