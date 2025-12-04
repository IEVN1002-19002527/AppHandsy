# Instrucciones para Conectar la Cámara

## Problema Identificado

Hay **DOS servidores Flask** diferentes en el proyecto:

1. **`src/app/app.py`** - Tiene el endpoint `/video_feed` y toda la lógica de reconocimiento de gestos
2. **`api_flask/src/app.py`** - Solo tiene endpoints REST (autenticación, perfiles, etc.) pero **NO tiene `/video_feed`**

El servidor que está corriendo actualmente en el puerto 5000 es el de `api_flask`, que **NO tiene el endpoint de video feed**, por eso la cámara no se conecta.

## Solución

### Opción 1: Ejecutar el servidor correcto (RECOMENDADO)

1. **Detener el servidor actual** (si está corriendo):
   ```powershell
   # Encontrar el proceso en el puerto 5000
   netstat -ano | findstr :5000
   # Matar el proceso (reemplazar PID con el número del proceso)
   taskkill /PID <PID> /F
   ```

2. **Ejecutar el servidor correcto** desde `src/app/`:
   ```powershell
   cd src/app
   python app.py
   ```

   O si prefieres ejecutarlo desde la raíz:
   ```powershell
   python src/app/app.py
   ```

### Opción 2: Ejecutar ambos servidores en puertos diferentes

1. **Servidor de API REST** (puerto 5000) - Para autenticación y perfiles:
   ```powershell
   cd api_flask/src
   python app.py
   ```

2. **Servidor de Reconocimiento de Gestos** (puerto 5001) - Para la cámara:
   ```powershell
   cd src/app
   python app.py
   ```
   
   Luego modificar los componentes Angular para usar el puerto 5001 para el video feed.

### Opción 3: Integrar todo en un solo servidor (LARGO PLAZO)

Agregar toda la funcionalidad de reconocimiento de gestos al servidor `api_flask/src/app.py`. Esto requiere:
- Importar cv2, mediapipe, numpy, tensorflow
- Cargar los modelos de reconocimiento
- Agregar la función `generate_frames()`
- Agregar el endpoint `/video_feed`
- Agregar todos los endpoints de predicción (`/get_prediction`, `/set_mode`, etc.)

## Verificación

Para verificar que el servidor correcto está corriendo:

1. Abre el navegador y ve a: `http://localhost:5000/video_feed`
2. Deberías ver el stream de video de la cámara
3. Si ves un error 404, significa que el servidor incorrecto está corriendo

## Nota Importante

El servidor `src/app/app.py` necesita:
- OpenCV (`cv2`)
- MediaPipe
- TensorFlow/Keras (para los modelos)
- Los archivos de modelo en `src/app/model/`

Asegúrate de tener todas las dependencias instaladas antes de ejecutar el servidor.

