@echo off
rem Abre o editor tambem para o celular na mesma rede Wi-Fi, com codigo de acesso.
cd /d "%~dp0"
call "INICIAR.bat" --rede %*
