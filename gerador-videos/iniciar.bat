@echo off
rem Windows: prepara na primeira vez e abre o painel
cd /d "%~dp0"
if not exist .venv\pronto (
  py -3 -m venv .venv || goto erro
  .venv\Scripts\python -m pip install -r requirements.txt || goto erro
  .venv\Scripts\python -m playwright install chromium || goto erro
  echo ok> .venv\pronto
)
.venv\Scripts\python -m gerador.app
pause
exit /b
:erro
echo.
echo A instalacao falhou. Confira a internet e se o Python 3.10 a 3.13 esta instalado.
pause
