# Backend HandTalk - MySQL con Laragon

## Requisitos Previos

1. **Laragon** instalado y ejecutándose
2. **MySQL** activo en Laragon
3. **PHP** (incluido en Laragon)

## Instalación

### 1. Configurar la Base de Datos

1. Abre **HeidiSQL** o **phpMyAdmin** desde Laragon
2. Ejecuta el script `database.sql` para crear la base de datos y las tablas:
   ```sql
   -- Ejecutar el contenido de database.sql
   ```

### 2. Configurar el Backend PHP

1. Copia la carpeta `backend` a la raíz de tu proyecto Laragon (normalmente `C:\laragon\www\`)
2. O configura un virtual host en Laragon apuntando a la carpeta `backend`

### 3. Configurar la Conexión

Edita `backend/config.php` y ajusta las credenciales si es necesario:
```php
define('DB_HOST', 'localhost');
define('DB_NAME', 'handtalk_db');
define('DB_USER', 'root');
define('DB_PASS', ''); // Contraseña de MySQL en Laragon (por defecto está vacía)
```

### 4. Configurar Angular

El servicio de Angular está configurado para usar:
```typescript
private readonly API_URL = 'http://localhost/backend/api';
```

Si usas un puerto diferente o un virtual host, actualiza esta URL en:
- `handtalk_env/app/auth.service.ts`
- `handtalk_env/app/profile.service.ts`

## Estructura de la API

### Endpoints Disponibles

#### Autenticación (`/api/auth.php`)
- `POST` - `action=login`: Iniciar sesión
- `POST` - `action=register`: Registrar nuevo usuario
- `GET` - `action=getUser`: Obtener información de usuario
- `GET` - `action=getAllUsers`: Obtener todos los usuarios

#### Perfiles (`/api/profile.php`)
- `GET` - `action=getProfile`: Obtener perfil completo
- `GET` - `action=getAllProfiles`: Obtener todos los perfiles
- `POST` - `action=saveProfile`: Guardar perfil
- `POST` - `action=updateModuleProgress`: Actualizar progreso de módulo

#### Multimedia (`/api/multimedia.php`)
- `GET` - `action=getAll`: Obtener todo el contenido
- `GET` - `action=getById`: Obtener por ID
- `POST` - `action=create`: Crear nuevo contenido
- `POST` - `action=update`: Actualizar contenido
- `POST` - `action=delete`: Eliminar contenido

#### Ayuda (`/api/help.php`)
- `POST`: Crear solicitud de ayuda
- `GET`: Obtener todas las solicitudes

#### Accesibilidad (`/api/accessibility.php`)
- `GET`: Obtener configuración de accesibilidad
- `POST`: Guardar configuración de accesibilidad

## Usuario por Defecto

- **Username**: `admin`
- **Password**: `admin123`
- **Email**: `admin@handtalk.com`
- **Rol**: `admin`

## Notas Importantes

1. **Seguridad**: En producción, considera:
   - Usar HTTPS
   - Implementar tokens JWT para autenticación
   - Validar y sanitizar todas las entradas
   - Usar prepared statements (ya implementado)

2. **CORS**: El backend está configurado para permitir CORS desde cualquier origen. En producción, restringe esto.

3. **Contraseñas**: Las contraseñas se almacenan con hash bcrypt.

4. **Migración de Datos**: Si tienes datos en localStorage, necesitarás crear un script de migración para transferirlos a MySQL.

## Solución de Problemas

### Error de conexión a la base de datos

**Paso 1: Ejecutar el script de diagnóstico**

1. Abre tu navegador y ve a: `http://localhost/backend/test_db.php`
2. El script te mostrará información detallada sobre:
   - Si las extensiones PDO están cargadas
   - Si MySQL está accesible
   - Si la base de datos existe
   - Qué tablas están creadas
   - Cuántos usuarios hay en la base de datos

**Paso 2: Verificar MySQL en Laragon**

1. Abre **Laragon**
2. Verifica que el botón de **MySQL** esté en verde (ejecutándose)
3. Si no está ejecutándose, haz clic en **"Start All"** o en el botón de MySQL

**Paso 3: Crear la base de datos**

Si el script indica que la base de datos no existe:

1. Abre **HeidiSQL** o **phpMyAdmin** desde Laragon
2. Ejecuta el script `database.sql` para crear la base de datos y las tablas
3. Ver instrucciones detalladas en `INSTRUCCIONES_INSTALACION.md`

**Paso 4: Verificar credenciales**

Edita `backend/config.php` y verifica:
```php
define('DB_HOST', 'localhost');  // Normalmente 'localhost' en Laragon
define('DB_NAME', 'handtalk_db'); // Nombre de la base de datos
define('DB_USER', 'root');        // Usuario por defecto en Laragon
define('DB_PASS', '');            // Contraseña por defecto (vacía) en Laragon
```

**Errores comunes y soluciones:**

- **Error 1049**: La base de datos no existe → Ejecuta `database.sql`
- **Error 1045**: Credenciales incorrectas → Verifica usuario y contraseña en `config.php`
- **Error 2002**: MySQL no está ejecutándose → Inicia MySQL en Laragon
- **PDO no cargado**: La extensión PHP PDO no está habilitada → Verifica `php.ini` en Laragon

### Error 404 en las peticiones
- Verifica que el servidor web (Apache/Nginx) esté ejecutándose
- Verifica la URL en los servicios de Angular
- Verifica que los archivos PHP estén en la ubicación correcta

### Error de CORS
- Verifica que los headers CORS estén configurados en `config.php`
- Verifica que el servidor permita peticiones desde el origen de Angular

