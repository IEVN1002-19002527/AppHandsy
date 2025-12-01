# Instrucciones para Configurar el Backend en Laragon

## Problema Actual
El error 404 indica que el servidor no encuentra los archivos PHP. Esto ocurre porque el backend debe estar en la carpeta `www` de Laragon.

## Solución

### Paso 1: Copiar el Backend a Laragon

1. **Ubicación actual del backend**: `C:\handsy2\backend\`
2. **Ubicación requerida**: `C:\laragon\www\backend\`

**Opciones:**

#### Opción A: Copiar manualmente
1. Abre el explorador de archivos
2. Navega a `C:\handsy2\backend\`
3. Copia toda la carpeta `backend` (incluyendo todas las subcarpetas)
4. Pega en `C:\laragon\www\`
5. Asegúrate de que la estructura sea: `C:\laragon\www\backend\api\auth.php`

#### Opción B: Usar comandos (PowerShell como Administrador)
```powershell
# Crear el directorio si no existe
New-Item -ItemType Directory -Force -Path "C:\laragon\www\backend"

# Copiar todo el contenido
Copy-Item -Path "C:\handsy2\backend\*" -Destination "C:\laragon\www\backend\" -Recurse -Force
```

### Paso 2: Verificar que Apache esté ejecutándose

1. Abre Laragon
2. Haz clic en "Start All" o verifica que Apache esté en verde
3. Si Apache no inicia, verifica el puerto 80 (puede estar ocupado)

### Paso 3: Verificar que el Backend Funciona

1. Abre tu navegador
2. Ve a: `http://localhost/backend/test.php`
3. Deberías ver: `{"success":true,"message":"PHP está funcionando correctamente"}`

### Paso 4: Verificar la Base de Datos

1. Abre HeidiSQL o phpMyAdmin desde Laragon
2. Verifica que la base de datos `handtalk_db` existe
3. Si no existe, ejecuta `database.sql` desde HeidiSQL

### Paso 5: Probar el API

1. Abre tu navegador
2. Ve a: `http://localhost/backend/api/auth.php?action=getAllUsers`
3. Deberías ver JSON con los usuarios (o un array vacío si no hay usuarios)

## Estructura de Carpetas Esperada

```
C:\laragon\www\
└── backend\
    ├── api\
    │   ├── auth.php
    │   ├── profile.php
    │   ├── multimedia.php
    │   ├── help.php
    │   └── accessibility.php
    ├── config.php
    ├── database.sql
    ├── .htaccess
    └── api\.htaccess
```

## Solución de Problemas

### Error 404: Archivo no encontrado
- Verifica que el backend esté en `C:\laragon\www\backend\`
- Verifica que Apache esté ejecutándose
- Verifica que el archivo `auth.php` exista en `C:\laragon\www\backend\api\`

### Error CORS: No 'Access-Control-Allow-Origin'
- Los headers CORS están configurados en `config.php` y `.htaccess`
- Si el error persiste, verifica que el módulo `mod_headers` esté habilitado en Apache
- Reinicia Apache desde Laragon

### Error de Base de Datos
- Verifica que MySQL esté ejecutándose en Laragon
- Verifica que la base de datos `handtalk_db` exista
- Verifica las credenciales en `config.php` (usuario: root, contraseña: vacía por defecto)

