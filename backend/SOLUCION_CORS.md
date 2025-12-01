# Solución de Problemas de CORS

## Problema
Error: `Access to XMLHttpRequest at 'http://localhost/backend/api/auth.php' from origin 'http://localhost:4200' has been blocked by CORS policy`

## Soluciones Implementadas

### 1. Proxy de Angular (Recomendado para Desarrollo)

Se ha configurado un proxy en `proxy.conf.json` que redirige las peticiones desde Angular (puerto 4200) al servidor PHP (puerto 80).

**Para usar el proxy:**
1. Reinicia el servidor de desarrollo de Angular:
   ```bash
   ng serve
   ```
   O si usas npm:
   ```bash
   npm start
   ```

2. El proxy está configurado en `angular.json` y se activa automáticamente.

3. Las URLs en los servicios ahora usan rutas relativas (`/backend/api`) en lugar de URLs absolutas.

### 2. Headers CORS en PHP

Se han mejorado los headers CORS en `backend/config.php` para permitir peticiones desde:
- `http://localhost:4200` (Angular dev server)
- `http://localhost:4201`
- `http://127.0.0.1:4200`
- `http://127.0.0.1:4201`

### 3. Archivos .htaccess

Se han creado archivos `.htaccess` en:
- `backend/.htaccess` - Para toda la carpeta backend
- `backend/api/.htaccess` - Específico para la API

Estos archivos configuran CORS a nivel de servidor web (Apache).

## Verificación

### Si el proxy funciona:
- Las peticiones se hacen a `/backend/api/...` (ruta relativa)
- No deberías ver errores de CORS en la consola
- Los usuarios deberían aparecer en el dashboard

### Si aún hay problemas de CORS:

1. **Verifica que Apache esté ejecutándose en Laragon**
   - El servidor web debe estar activo (botón verde)

2. **Verifica que el módulo mod_headers esté habilitado en Apache**
   - En Laragon, esto debería estar habilitado por defecto

3. **Verifica la ruta del backend**
   - El backend debe estar en `C:\laragon\www\backend\` o configurado como virtual host
   - O ajusta la URL en `proxy.conf.json` según tu configuración

4. **Reinicia el servidor de Angular**
   - El proxy solo se carga al iniciar el servidor

5. **Verifica la consola del navegador**
   - Abre las herramientas de desarrollador (F12)
   - Ve a la pestaña "Network"
   - Verifica que las peticiones se hagan correctamente

## Alternativa: Usar URLs Absolutas

Si el proxy no funciona, puedes volver a usar URLs absolutas pero asegúrate de que los headers CORS estén correctamente configurados:

En `auth.service.ts` y `profile.service.ts`:
```typescript
private readonly API_URL = 'http://localhost/backend/api';
```

Y verifica que `backend/config.php` tenga los headers CORS correctos.

## Nota para Producción

En producción, deberás:
1. Configurar CORS correctamente en el servidor
2. Usar URLs absolutas del servidor de producción
3. Asegurarte de que solo los orígenes permitidos puedan hacer peticiones

