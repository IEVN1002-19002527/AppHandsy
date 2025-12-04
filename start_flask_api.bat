@echo off
echo ========================================
echo Iniciando servidor Flask para API REST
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
echo Este servidor incluye:
echo - Endpoints de autenticacion (/api/auth)
echo - Endpoints de perfil (/api/profile)
echo - Endpoints de accesibilidad (/api/accessibility)
echo.
cd api_flask\src
python app.py
pause

