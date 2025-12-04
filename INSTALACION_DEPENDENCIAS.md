# Instalación de Dependencias para Flask API

## Problema

El servidor Flask requiere varias dependencias para el reconocimiento de gestos:
- `mediapipe` - Para detección de manos
- `tensorflow` - Para modelos de reconocimiento de gestos
- `opencv-python` - Para procesamiento de video

## Solución Rápida

### Opción 1: Instalar desde requirements.txt (RECOMENDADO)

```powershell
cd api_flask
pip install -r requirements.txt
```

Esto instalará todas las dependencias necesarias.

### Opción 2: Instalar solo las dependencias críticas

```powershell
pip install mediapipe==0.10.14 tensorflow==2.15.0 opencv-python==4.12.0.88
```

### Opción 3: Instalar manualmente una por una

```powershell
pip install mediapipe==0.10.14
pip install tensorflow==2.15.0
pip install opencv-python==4.12.0.88
```

## Nota Importante

- **TensorFlow** es muy pesado (~300MB) y puede tardar varios minutos en instalarse
- **MediaPipe** también es grande (~50MB)
- La instalación puede tardar 5-10 minutos dependiendo de tu conexión

## Verificación

Después de instalar, verifica que estén instaladas:

```powershell
pip list | Select-String -Pattern "mediapipe|tensorflow|opencv"
```

Deberías ver:
- `mediapipe` versión 0.10.14
- `tensorflow` versión 2.15.0
- `opencv-python` versión 4.12.0.88

## Ejecutar el Servidor

Una vez instaladas las dependencias:

```powershell
cd api_flask\src
python app.py
```

El servidor debería iniciar sin errores y mostrar mensajes como:
- `✓ TensorFlow importado correctamente`
- `✓ MediaPipe disponible`
- `✓ Cámara abierta en índice X`

## Si Aún Hay Errores

El código ahora maneja mejor las dependencias faltantes. Si alguna dependencia no está disponible:
- El servidor seguirá funcionando
- Los endpoints REST funcionarán normalmente
- Solo el reconocimiento de gestos no funcionará hasta instalar las dependencias

## Dependencias Opcionales

Si solo necesitas los endpoints REST (sin reconocimiento de gestos), puedes ejecutar el servidor sin instalar:
- `mediapipe`
- `tensorflow`

Pero necesitarás:
- `Flask`
- `Flask-CORS`
- `Flask-MySQLdb`
- `bcrypt`
- `opencv-python` (para el video feed básico)

