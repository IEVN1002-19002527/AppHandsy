# Diagnóstico de Detección de Señas

## Problemas Comunes y Soluciones

### 1. MediaPipe no está instalado

**Síntoma:** No se detectan manos en el video

**Solución:**
```powershell
pip install mediapipe==0.10.14
```

**Verificación:**
- Al iniciar el servidor, deberías ver: `✓ MediaPipe Hands inicializado correctamente`
- Si ves: `⚠ MediaPipe no está disponible`, entonces MediaPipe no está instalado

### 2. Modelo de TensorFlow no está cargado

**Síntoma:** Se detectan manos pero no se reconocen gestos

**Solución:**
- Verifica que el modelo esté en: `src/app/model/gesture_model.h5` o `src/app/model/gesture_model_camera.h5`
- El servidor buscará automáticamente en estas ubicaciones

**Verificación:**
- Al iniciar el servidor, deberías ver: `✓✓✓ Modelo de letras cargado correctamente!`
- Si ves: `⚠ Modelo de letras NO encontrado`, entonces el modelo no está en las rutas esperadas

### 3. Modo no está configurado correctamente

**Síntoma:** El componente Angular carga pero no detecta

**Solución:**
- Verifica que el componente Angular llame a `/set_mode` cuando se carga
- Verifica en los logs del servidor: `🔄 Modo cambiado: X → letters`

**Verificación:**
- Abre la consola del navegador (F12)
- Deberías ver: `Modo establecido a letters`
- Si hay error, verifica que el servidor Flask esté corriendo en `http://localhost:5000`

### 4. Umbral de confianza muy alto

**Síntoma:** Se detectan manos pero la confianza es muy baja

**Solución:**
- El código usa umbrales adaptativos:
  - Si confianza máxima < 0.30: umbral = 0.15
  - Si confianza máxima < 0.50: umbral = 0.25
  - Si confianza máxima >= 0.50: umbral = 0.40

**Mejoras:**
- Mejor iluminación
- Fondo uniforme
- Mano más cerca de la cámara
- Reentrenar el modelo con tus propias imágenes

### 5. Cámara no está capturando bien

**Síntoma:** El video feed muestra error o está en negro

**Solución:**
- Verifica que la cámara esté conectada
- Verifica permisos de la cámara en Windows
- Prueba con diferentes índices de cámara (0-4)

**Verificación:**
- Al iniciar el servidor, deberías ver: `✓ Cámara abierta en índice X`
- Si ves: `Camera not available`, entonces la cámara no está disponible

## Pasos de Diagnóstico

1. **Verificar que el servidor esté corriendo:**
   ```powershell
   cd api_flask\src
   python app.py
   ```

2. **Revisar los mensajes de inicio:**
   - Debe mostrar: `✓ TensorFlow importado correctamente`
   - Debe mostrar: `✓ MediaPipe Hands inicializado correctamente`
   - Debe mostrar: `✓✓✓ Modelo de letras cargado correctamente!`
   - Debe mostrar: `✓ Cámara abierta en índice X`

3. **Verificar que el modo esté configurado:**
   - Abre la consola del navegador (F12)
   - Deberías ver: `Modo establecido a letters`
   - O verifica en los logs del servidor: `🔄 Modo cambiado: X → letters`

4. **Verificar que se detecten manos:**
   - En los logs del servidor cada ~10 segundos deberías ver:
   - `🔍 Debug frame X: Manos detectadas=1, Modo=letters, Modelo=✓`
   - Si siempre muestra `Manos detectadas=0`, MediaPipe no está detectando manos

5. **Verificar que el modelo esté funcionando:**
   - En los logs deberías ver ocasionalmente:
   - `🔍 Debug detect_gesture: Letra=X, Confianza=0.XXX`
   - Si no ves estos mensajes, el modelo no está procesando

6. **Probar el endpoint directamente:**
   ```powershell
   # En otra terminal
   curl http://localhost:5000/get_prediction
   ```
   Debería retornar JSON con la predicción actual

## Endpoints de Diagnóstico

- `GET /get_prediction` - Ver estado actual de detección
  - Retorna: `prediction`, `detected_letter`, `target_letter`, `letter_detected`, `mode`, `model_available`, `mediapipe_available`

- `POST /set_mode` - Establecer modo
  - Body: `{"mode": "letters"}`
  - Retorna: `{"success": true, "mode": "letters"}`

## Logs Útiles

El servidor ahora imprime logs de diagnóstico:
- Cada 300 frames (~10 segundos): Estado de manos detectadas
- Cuando detecta una letra: Confianza y letra detectada
- Cuando cambia el modo: `🔄 Modo cambiado`
- Errores: Se imprimen con `❌ Error`

Revisa estos logs para identificar dónde está el problema.

