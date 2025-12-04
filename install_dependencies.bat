@echo off
echo ========================================
echo Instalando dependencias de Flask API
echo ========================================
echo.

REM Activar entorno virtual
echo Activando entorno virtual...
call src\Scripts\activate.bat
if errorlevel 1 (
    echo ERROR: No se pudo activar el entorno virtual.
    echo Asegurate de que el entorno virtual existe en src\Scripts\
    pause
    exit /b 1
)

echo.
echo Instalando dependencias desde requirements.txt...
cd api_flask
pip install -r requirements.txt

echo.
echo ========================================
echo Instalacion completada
echo ========================================
echo.
echo Verificando instalacion de dependencias criticas...
pip show mediapipe tensorflow
echo.
pause

