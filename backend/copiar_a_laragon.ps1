# Script PowerShell para copiar el backend a Laragon
# Ejecutar como Administrador

Write-Host "Copiando backend a Laragon..." -ForegroundColor Green

$sourcePath = "C:\handsy2\backend"
$destPath = "C:\laragon\www\backend"

# Verificar que la carpeta fuente existe
if (-not (Test-Path $sourcePath)) {
    Write-Host "Error: No se encuentra la carpeta fuente: $sourcePath" -ForegroundColor Red
    exit 1
}

# Crear el directorio de destino si no existe
if (-not (Test-Path $destPath)) {
    Write-Host "Creando directorio: $destPath" -ForegroundColor Yellow
    New-Item -ItemType Directory -Force -Path $destPath | Out-Null
}

# Copiar todos los archivos
Write-Host "Copiando archivos..." -ForegroundColor Yellow
Copy-Item -Path "$sourcePath\*" -Destination $destPath -Recurse -Force

Write-Host "¡Copia completada!" -ForegroundColor Green
Write-Host "Backend copiado a: $destPath" -ForegroundColor Cyan
Write-Host ""
Write-Host "Próximos pasos:" -ForegroundColor Yellow
Write-Host "1. Verifica que Apache esté ejecutándose en Laragon" -ForegroundColor White
Write-Host "2. Abre: http://localhost/backend/test.php" -ForegroundColor White
Write-Host "3. Si ves JSON, el backend está funcionando correctamente" -ForegroundColor White

