# Verificación del Proxy

## Problema
El servidor está devolviendo HTML (index.html de Angular) en lugar de JSON del servidor PHP.

## Solución Temporal: Usar URL Absoluta

Si el proxy no funciona, puedes cambiar temporalmente a usar URLs absolutas:

### En `handtalk_env/app/auth.service.ts`:
```typescript
// Cambiar de:
private readonly API_URL = '/backend/api';

// A:
private readonly API_URL = 'http://localhost/backend/api';
```

### En `handtalk_env/app/profile.service.ts`:
```typescript
// Cambiar de:
private readonly API_URL = '/backend/api';

// A:
private readonly API_URL = 'http://localhost/backend/api';
```

## Verificar que el Backend Funciona

1. Abre en el navegador: `http://localhost/backend/api/auth.php?action=getAllUsers`
2. Deberías ver JSON, no HTML
3. Si ves HTML, verifica:
   - Que Apache esté ejecutándose en Laragon
   - Que el backend esté en `C:\laragon\www\backend\`
   - Que el archivo `auth.php` exista en `C:\laragon\www\backend\api\`

## Verificar el Proxy

1. Reinicia el servidor de Angular: `ng serve`
2. Abre las herramientas de desarrollador (F12)
3. Ve a la pestaña "Network"
4. Busca la petición a `/backend/api/auth.php`
5. Verifica:
   - Status: 200
   - Response Headers: `Content-Type: application/json`
   - Response Body: Debe ser JSON, no HTML

## Si el Proxy No Funciona

1. Usa URLs absolutas temporalmente (como se muestra arriba)
2. Asegúrate de que los headers CORS estén configurados en `backend/config.php`
3. Verifica que `.htaccess` esté en la carpeta `backend/`

