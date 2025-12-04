"""
Aplicación principal Flask
Contiene todos los endpoints de la API
"""
import sys
import os

# Ajustar el path para importar config cuando se ejecuta desde src/
current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(current_dir)
if parent_dir not in sys.path:
    sys.path.insert(0, parent_dir)

from flask import Flask, jsonify, request, Response
from flask_mysqldb import MySQL
from flask_cors import CORS
from src.config import config
import json
from datetime import datetime
import bcrypt
import cv2
import numpy as np
import os
import random

# Importar MediaPipe con manejo de errores
try:
    import mediapipe as mp
    MEDIAPIPE_AVAILABLE = True
except ImportError:
    print("⚠ ADVERTENCIA: MediaPipe no está instalado. El reconocimiento de gestos no funcionará.")
    print("  Instala con: pip install mediapipe==0.10.14")
    mp = None
    MEDIAPIPE_AVAILABLE = False

app = Flask(__name__)
app.config.from_object(config['development'])

CORS(app, resources={r"/api/*": {"origins": "http://localhost:4200"}, r"/video_feed": {"origins": "*"}, r"/*": {"origins": "*"}})

conexion = MySQL(app)

# Variable global para la cámara
camera = None

# ==================== VARIABLES GLOBALES PARA RECONOCIMIENTO DE GESTOS ====================

# Modelos de TensorFlow
model = None
number_model = None
month_model = None
day_model = None
word_model = None

# Variables para letras
asl_letters = ['A','B','C','D','E','F','G','H','I','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y']
class_names = []
for i in range(25):
    if i < 9:
        class_names.append(asl_letters[i])
    elif i == 9:
        class_names.append('J')
    else:
        class_names.append(asl_letters[i-1] if (i-1) < len(asl_letters) else f'Clase_{i}')

current_prediction = "Esperando gesto..."
available_letters = ['A','B','C','D','E','F','G','H','I','K','L','M','N','O']
current_letter_index = 0
letter_detected = False

# Variables para números
available_numbers = ['0', '1', '2', '3', '4', '5']
current_number_index = 0
number_detected = False
current_number_prediction = "Esperando gesto..."

# Variables para meses
available_months = ['enero', 'febrero', 'marzo', 'abril']
current_month_index = 0
month_detected = False
current_month_prediction = "Esperando gesto..."
month_sequence = []
is_recording_month = False

# Variables para días
available_days = ['lunes', 'martes', 'miercoles', 'jueves']
current_day_index = 0
day_detected = False
current_day_prediction = "Esperando gesto..."
day_sequence = []
is_recording_day = False

# Variables para palabras
available_words = ['hola', 'adios', 'gracias', 'si']
current_word_index = 0
word_detected = False
current_word_prediction = "Esperando gesto..."
word_sequence = []
is_recording_word = False

# Variables para traductor
translator_prediction = "Esperando detección..."
translator_sequence = []

# Modo actual
mode = 'letters'
SEQUENCE_LENGTH = 30

# Contador para diagnóstico de detección
no_detection_count = 0

# MediaPipe Hands
if MEDIAPIPE_AVAILABLE and mp is not None:
    try:
        mp_hands = mp.solutions.hands
        # Reducir umbral de detección para mejor sensibilidad (0.5 es más permisivo que 0.7)
        # También reducir umbral de tracking para mantener detección más estable
        hands = mp_hands.Hands(
            max_num_hands=2, 
            min_detection_confidence=0.3,  # Reducido aún más para mejor sensibilidad
            min_tracking_confidence=0.3,   # Reducido para mejor tracking continuo
            model_complexity=1             # Complejidad del modelo (0=rápido, 1=balanceado, 2=lento pero preciso)
        )
        mp_drawing = mp.solutions.drawing_utils
        print("✓ MediaPipe Hands configurado con:")
        print("  - min_detection_confidence: 0.3 (alta sensibilidad)")
        print("  - min_tracking_confidence: 0.3 (tracking continuo)")
        print("  - model_complexity: 1 (balanceado)")
    except Exception as e:
        print(f"⚠ Error al inicializar MediaPipe: {e}")
        mp_hands = None
        hands = None
        mp_drawing = None
else:
    mp_hands = None
    hands = None
    mp_drawing = None
    print("⚠ MediaPipe no disponible - El reconocimiento de gestos no funcionará")

# ==================== CARGA DE MODELOS DE TENSORFLOW ====================

try:
    import tensorflow as tf
    TENSORFLOW_AVAILABLE = True
    print(f"✓ TensorFlow importado correctamente - versión {tf.__version__}")
    
    # Configurar función de carga de modelo con manejo de compatibilidad
    def load_model_compatible(model_path):
        """Cargar modelo con manejo de compatibilidad para versiones antiguas"""
        import h5py
        import json
        
        # Primero verificar que el archivo existe y es válido
        if not os.path.exists(model_path):
            raise FileNotFoundError(f"Modelo no encontrado: {model_path}")
        
        try:
            # Intentar cargar con compile=False primero (método más compatible)
            return tf.keras.models.load_model(model_path, compile=False)
        except Exception as e1:
            error_msg = str(e1)
            print(f"⚠ Intento 1 falló: {error_msg[:100]}...")
            
            try:
                # Intentar cargar normalmente
                return tf.keras.models.load_model(model_path)
            except Exception as e2:
                error_msg2 = str(e2)
                print(f"⚠ Intento 2 falló: {error_msg2[:100]}...")
                
                # Si el error es de compatibilidad, intentar solución avanzada
                if 'batch_shape' in error_msg2 or 'DTypePolicy' in error_msg2 or 'Unknown dtype policy' in error_msg2:
                    try:
                        # Solución: cargar manualmente y reconstruir el modelo
                        print("🔧 Intentando carga con compatibilidad avanzada...")
                        
                        # Leer la configuración del modelo desde el archivo H5
                        with h5py.File(model_path, 'r') as f:
                            if 'model_weights' in f:
                                # El modelo tiene estructura estándar de Keras
                                # Intentar cargar solo los pesos y reconstruir la arquitectura
                                print("  Estructura H5 detectada, intentando reconstrucción...")
                                
                                # Cargar con safe_mode=False para modelos antiguos
                                try:
                                    return tf.keras.models.load_model(
                                        model_path, 
                                        compile=False,
                                        safe_mode=False
                                    )
                                except:
                                    # Si safe_mode=False no funciona, intentar con custom_objects mínimos
                                    from tensorflow.keras.layers import InputLayer, Conv2D, MaxPooling2D, Flatten, Dense, Dropout
                                    
                                    class CompatibleInputLayer(InputLayer):
                                        def __init__(self, *args, **kwargs):
                                            if 'batch_shape' in kwargs:
                                                batch_shape = kwargs.pop('batch_shape')
                                                if batch_shape and len(batch_shape) > 1:
                                                    kwargs['input_shape'] = batch_shape[1:]
                                            super().__init__(*args, **kwargs)
                                    
                                    # DTypePolicy compatible - simular el comportamiento antiguo
                                    class DTypePolicyCompat:
                                        def __init__(self, name='float32', **kwargs):
                                            self.name = name
                                            self._dtype = name
                                        
                                        def __call__(self, *args, **kwargs):
                                            return self.name
                                        
                                        def __getattr__(self, name):
                                            # Retornar atributos comunes de Policy
                                            if name == 'dtype':
                                                return self._dtype
                                            if name == 'compute_dtype':
                                                return self._dtype
                                            return None
                                        
                                        def get_config(self):
                                            return {'name': self.name}
                                        
                                        @classmethod
                                        def from_config(cls, config):
                                            return cls(**config)
                                    
                                    custom_objects = {
                                        'InputLayer': CompatibleInputLayer,
                                        'DTypePolicy': DTypePolicyCompat,
                                    }
                                    
                                    return tf.keras.models.load_model(
                                        model_path, 
                                        compile=False, 
                                        custom_objects=custom_objects,
                                        safe_mode=False
                                    )
                            else:
                                raise Exception("Estructura de archivo H5 no reconocida")
                    except Exception as e3:
                        print(f"✗ Carga con compatibilidad avanzada falló: {e3}")
                        # Último recurso: informar al usuario que necesita reentrenar
                        raise Exception(
                            f"El modelo no es compatible con TensorFlow {tf.__version__}. "
                            f"Por favor, reentrena el modelo ejecutando los scripts de entrenamiento."
                        )
                else:
                    # Si no es un error de compatibilidad, re-lanzar el error original
                    raise e2
    
    load_model_func = load_model_compatible
    print(f"✓ Función de carga de modelos configurada con compatibilidad")
    
    if load_model_func is None:
        print("⚠ No se pudo configurar la función de carga de modelos")
        print("  Los modelos no se cargarán")
    else:
        # Buscar modelos en múltiples ubicaciones
        script_dir = os.path.dirname(os.path.abspath(__file__))  # api_flask/src
        api_flask_dir = os.path.dirname(script_dir)  # api_flask
        project_root = os.path.dirname(api_flask_dir)  # directorio raíz del proyecto
        
        # Cargar modelo de letras
        model_paths = [
            os.path.join(project_root, 'src', 'app', 'model', 'gesture_model_camera.h5'),  # Ruta principal
            os.path.join(project_root, 'src', 'app', 'model', 'gesture_model.h5'),
            os.path.join(script_dir, 'model', 'gesture_model_camera.h5'),  # api_flask/src/model
            os.path.join(script_dir, 'model', 'gesture_model.h5'),
            os.path.join(api_flask_dir, 'model', 'gesture_model_camera.h5'),  # api_flask/model
            os.path.join(api_flask_dir, 'model', 'gesture_model.h5'),
        ]
        
        print(f"🔍 Buscando modelos en:")
        for path in model_paths:
            exists = os.path.exists(path)
            status = "✓" if exists else "✗"
            print(f"  {status} {path}")
        
        MODEL_PATH = None
        for path in model_paths:
            if os.path.exists(path):
                MODEL_PATH = path
                print(f"✓ Modelo de letras encontrado: {path}")
                break
        
        if MODEL_PATH and load_model_func:
            try:
                print(f"📦 Cargando modelo desde: {MODEL_PATH}")
                model = load_model_func(MODEL_PATH)
                print(f"✓✓✓ Modelo de letras cargado correctamente!")
            except Exception as e:
                error_msg = str(e)
                print(f"✗ Error al cargar modelo de letras: {error_msg}")
                
                # Verificar si es un problema de compatibilidad
                if 'batch_shape' in error_msg or 'DTypePolicy' in error_msg or 'Unknown dtype policy' in error_msg:
                    print("⚠ PROBLEMA DE COMPATIBILIDAD DETECTADO:")
                    print("  El modelo fue entrenado con una versión antigua de Keras/TensorFlow")
                    print("  SOLUCIONES POSIBLES:")
                    print("  1. Reentrenar el modelo con TensorFlow 2.15.0")
                    print("  2. Usar TensorFlow 2.10 o anterior (puede tener problemas)")
                    print("  3. Convertir el modelo a formato compatible")
                    print("  Por ahora, el reconocimiento de gestos NO funcionará sin el modelo cargado.")
                
                import traceback
                traceback.print_exc()
                model = None
        elif not MODEL_PATH:
            print("⚠ Modelo de letras NO encontrado en ninguna de las rutas buscadas")
            print("  Asegúrate de que el archivo 'gesture_model_camera.h5' existe en:")
            print(f"    - {os.path.join(project_root, 'src', 'app', 'model')}")
            print(f"    - {os.path.join(script_dir, 'model')}")
            model = None
        elif not load_model_func:
            print("⚠ No se puede cargar el modelo: función load_model no disponible")
            model = None
        
        # Cargar modelo de números
        number_model_paths = [
            os.path.join(project_root, 'src', 'app', 'model', 'number_model_camera.h5'),
            os.path.join(project_root, 'src', 'app', 'model', 'number_model.h5'),
            os.path.join(script_dir, 'model', 'number_model_camera.h5'),
            os.path.join(script_dir, 'model', 'number_model.h5'),
            os.path.join(api_flask_dir, 'model', 'number_model_camera.h5'),
            os.path.join(api_flask_dir, 'model', 'number_model.h5'),
        ]
        
        NUMBER_MODEL_PATH = None
        for path in number_model_paths:
            if os.path.exists(path):
                NUMBER_MODEL_PATH = path
                print(f"✓ Modelo de números encontrado: {path}")
                break
        
        if NUMBER_MODEL_PATH and load_model_func:
            try:
                number_model = load_model_func(NUMBER_MODEL_PATH, compile=False)
                print(f"✓✓✓ Modelo de números cargado correctamente!")
            except Exception as e:
                try:
                    number_model = load_model_func(NUMBER_MODEL_PATH)
                    print(f"✓✓✓ Modelo de números cargado correctamente!")
                except Exception as e2:
                    print(f"✗ Error al cargar modelo de números: {e2}")
                    number_model = None
        
        # Cargar modelo de meses
        month_model_paths = [
            os.path.join(project_root, 'src', 'app', 'model', 'month_model_camera.h5'),
            os.path.join(project_root, 'src', 'app', 'model', 'month_model.h5'),
            os.path.join(script_dir, 'model', 'month_model_camera.h5'),
            os.path.join(script_dir, 'model', 'month_model.h5'),
            os.path.join(api_flask_dir, 'model', 'month_model_camera.h5'),
            os.path.join(api_flask_dir, 'model', 'month_model.h5'),
        ]
        
        MONTH_MODEL_PATH = None
        for path in month_model_paths:
            if os.path.exists(path):
                MONTH_MODEL_PATH = path
                print(f"✓ Modelo de meses encontrado: {path}")
                break
        
        if MONTH_MODEL_PATH and load_model_func:
            try:
                month_model = load_model_func(MONTH_MODEL_PATH, compile=False)
                print(f"✓✓✓ Modelo de meses cargado correctamente!")
            except Exception as e:
                try:
                    month_model = load_model_func(MONTH_MODEL_PATH)
                    print(f"✓✓✓ Modelo de meses cargado correctamente!")
                except Exception as e2:
                    print(f"✗ Error al cargar modelo de meses: {e2}")
                    month_model = None
        
        # Cargar modelo de días
        day_model_paths = [
            os.path.join(project_root, 'src', 'app', 'model', 'day_model_camera.h5'),
            os.path.join(project_root, 'src', 'app', 'model', 'day_model.h5'),
            os.path.join(script_dir, 'model', 'day_model_camera.h5'),
            os.path.join(script_dir, 'model', 'day_model.h5'),
            os.path.join(api_flask_dir, 'model', 'day_model_camera.h5'),
            os.path.join(api_flask_dir, 'model', 'day_model.h5'),
        ]
        
        DAY_MODEL_PATH = None
        for path in day_model_paths:
            if os.path.exists(path):
                DAY_MODEL_PATH = path
                print(f"✓ Modelo de días encontrado: {path}")
                break
        
        if DAY_MODEL_PATH and load_model_func:
            try:
                day_model = load_model_func(DAY_MODEL_PATH, compile=False)
                print(f"✓✓✓ Modelo de días cargado correctamente!")
            except Exception as e:
                try:
                    day_model = load_model_func(DAY_MODEL_PATH)
                    print(f"✓✓✓ Modelo de días cargado correctamente!")
                except Exception as e2:
                    print(f"✗ Error al cargar modelo de días: {e2}")
                    day_model = None
        
        # Cargar modelo de palabras
        word_model_paths = [
            os.path.join(project_root, 'src', 'app', 'model', 'word_model_camera.h5'),
            os.path.join(project_root, 'src', 'app', 'model', 'word_model.h5'),
            os.path.join(script_dir, 'model', 'word_model_camera.h5'),
            os.path.join(script_dir, 'model', 'word_model.h5'),
            os.path.join(api_flask_dir, 'model', 'word_model_camera.h5'),
            os.path.join(api_flask_dir, 'model', 'word_model.h5'),
        ]
        
        WORD_MODEL_PATH = None
        for path in word_model_paths:
            if os.path.exists(path):
                WORD_MODEL_PATH = path
                print(f"✓ Modelo de palabras encontrado: {path}")
                break
        
        if WORD_MODEL_PATH and load_model_func:
            try:
                word_model = load_model_func(WORD_MODEL_PATH, compile=False)
                print(f"✓✓✓ Modelo de palabras cargado correctamente!")
            except Exception as e:
                try:
                    word_model = load_model_func(WORD_MODEL_PATH)
                    print(f"✓✓✓ Modelo de palabras cargado correctamente!")
                except Exception as e2:
                    print(f"✗ Error al cargar modelo de palabras: {e2}")
                    word_model = None

except ImportError as e:
    print(f"✗✗✗ ERROR: TensorFlow no está instalado: {e}")
    print("  Instala con: pip install tensorflow==2.15.0")
    print("  O ejecuta: install_dependencies.bat")
    TENSORFLOW_AVAILABLE = False
    tf = None
    load_model_func = None
    model = None
    number_model = None
    month_model = None
    day_model = None
    word_model = None

except ImportError as e:
    print(f"✗✗✗ ERROR: TensorFlow no está instalado: {e}")
    print("  Instala con: pip install tensorflow==2.15.0")
    print("  O ejecuta: install_dependencies.bat")
    TENSORFLOW_AVAILABLE = False
    tf = None
    load_model_func = None
    model = None
    number_model = None
    month_model = None
    day_model = None
    word_model = None
except Exception as e:
    print(f"✗✗✗ ERROR inesperado al cargar modelos: {e}")
    import traceback
    traceback.print_exc()
    # Asegurar que las variables estén definidas incluso si hay error
    if 'load_model_func' not in locals() or load_model_func is None:
        load_model_func = None


# ==================== FUNCIONES HELPER ====================

def leer_usuario_bd(username):
    """Leer usuario de la base de datos"""
    try:
        cursor = conexion.connection.cursor()
        sql = "SELECT id, username, email, password, role FROM users WHERE username = %s"
        cursor.execute(sql, (username,))
        datos = cursor.fetchone()
        if datos != None:
            usuario = {
                'id': datos[0],
                'username': datos[1],
                'email': datos[2],
                'password': datos[3],
                'role': datos[4]
            }
            return usuario
        else:
            return None
    except Exception as ex:
        raise ex


def leer_perfil_bd(username):
    """Leer perfil completo de la base de datos"""
    try:
        cursor = conexion.connection.cursor()
        sql = "SELECT * FROM user_profiles WHERE username = %s"
        cursor.execute(sql, (username,))
        datos = cursor.fetchone()
        return datos
    except Exception as ex:
        raise ex


# ==================== ENDPOINTS DE AUTENTICACIÓN ====================

@app.route('/api/auth', methods=['POST', 'GET'])
def auth():
    """Manejar autenticación: login, register, createUser, getUser, getAllUsers"""
    try:
        if request.method == 'POST':
            data = request.json
            action = data.get('action', '')

            if action == 'login':
                username = data.get('username', '')
                password = data.get('password', '')

                cursor = conexion.connection.cursor()
                sql = "SELECT id, username, email, password, role FROM users WHERE username = %s"
                cursor.execute(sql, (username,))
                user = cursor.fetchone()

                # Si no existe el usuario admin, crearlo
                if not user and username == 'admin' and password == 'admin123':
                    hashed_password = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
                    cursor.execute(
                        "INSERT INTO users (username, email, password, role) VALUES (%s, %s, %s, 'admin')",
                        (username, 'admin@handtalk.com', hashed_password)
                    )
                    conexion.connection.commit()
                    
                    # Crear perfil y estadísticas iniciales
                    cursor.execute(
                        "INSERT INTO user_profiles (username, email) VALUES (%s, %s)",
                        (username, 'admin@handtalk.com')
                    )
                    cursor.execute("INSERT INTO user_statistics (username) VALUES (%s)", (username,))
                    cursor.execute("INSERT INTO user_notifications (username) VALUES (%s)", (username,))
                    cursor.execute("INSERT INTO accessibility_settings (username) VALUES (%s)", (username,))
                    conexion.connection.commit()
                    
                    # Obtener el usuario recién creado
                    cursor.execute(sql, (username,))
                    user = cursor.fetchone()

                if user and bcrypt.checkpw(password.encode('utf-8'), user[3].encode('utf-8')):
                    usuario = {
                        'id': user[0],
                        'username': user[1],
                        'email': user[2],
                        'role': user[4]
                    }
                    return jsonify({'user': usuario, 'mensaje': 'Login exitoso', 'exito': True})
                else:
                    return jsonify({'mensaje': 'Credenciales inválidas', 'exito': False})

            elif action == 'register' or action == 'createUser':
                username = data.get('username', '')
                email = data.get('email', '')
                password = data.get('password', '')
                role = data.get('role', 'user')

                usuario = leer_usuario_bd(username)
                if usuario != None:
                    return jsonify({'mensaje': 'El usuario o email ya existe', 'exito': False})

                cursor = conexion.connection.cursor()
                hashed_password = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
                sql = "INSERT INTO users (username, email, password, role) VALUES (%s, %s, %s, %s)"
                cursor.execute(sql, (username, email, hashed_password, role))
                conexion.connection.commit()

                # Crear perfil inicial
                cursor.execute("INSERT INTO user_profiles (username, email) VALUES (%s, %s)", (username, email))
                cursor.execute("INSERT INTO user_statistics (username) VALUES (%s)", (username,))
                cursor.execute("INSERT INTO user_notifications (username) VALUES (%s)", (username,))
                cursor.execute("INSERT INTO accessibility_settings (username) VALUES (%s)", (username,))
                conexion.connection.commit()

                mensaje = 'Usuario registrado correctamente' if action == 'register' else 'Usuario creado correctamente'
                return jsonify({'mensaje': mensaje, 'exito': True})

        elif request.method == 'GET':
            action = request.args.get('action', '')

            if action == 'getUser':
                username = request.args.get('username', '')
                usuario = leer_usuario_bd(username)
                
                if usuario != None:
                    usuario.pop('password', None)
                    return jsonify({'user': usuario, 'mensaje': 'Usuario encontrado', 'exito': True})
                else:
                    return jsonify({'mensaje': 'Usuario no encontrado', 'exito': False})

            elif action == 'getAllUsers':
                cursor = conexion.connection.cursor()
                sql = "SELECT id, username, email, role, created_at FROM users ORDER BY created_at DESC"
                cursor.execute(sql)
                datos = cursor.fetchall()
                
                usuarios = []
                for fila in datos:
                    usuario = {
                        'id': fila[0],
                        'username': fila[1],
                        'email': fila[2],
                        'role': fila[3] if fila[3] else 'user',
                        'created_at': fila[4].isoformat() if fila[4] else None
                    }
                    usuarios.append(usuario)
                
                return jsonify({'users': usuarios, 'mensaje': 'Usuarios encontrados', 'exito': True})

        return jsonify({'mensaje': 'Método no permitido', 'exito': False})
    except Exception as ex:
        return jsonify({'mensaje': f'Error: {str(ex)}', 'exito': False})


# ==================== ENDPOINTS DE PERFIL ====================

@app.route('/api/profile', methods=['GET', 'POST'])
def profile():
    """Manejar perfiles de usuario"""
    try:
        if request.method == 'GET':
            username = request.args.get('username', '')
            action = request.args.get('action', 'getProfile')

            if action == 'getProfile':
                cursor = conexion.connection.cursor()
                
                # Obtener perfil completo
                sql = "SELECT * FROM user_profiles WHERE username = %s"
                cursor.execute(sql, (username,))
                profile = cursor.fetchone()

                if not profile:
                    return jsonify({'mensaje': 'Perfil no encontrado', 'exito': False})

                # Obtener estadísticas
                sql = "SELECT * FROM user_statistics WHERE username = %s"
                cursor.execute(sql, (username,))
                stats = cursor.fetchone()

                # Obtener progreso por módulo
                sql = "SELECT module_name, progress FROM module_progress WHERE username = %s"
                cursor.execute(sql, (username,))
                module_data = cursor.fetchall()
                module_progress = {row[0]: row[1] for row in module_data}

                # Obtener historial de actividades
                sql = """SELECT activity_date as date, module_name as module, lessons, time_minutes 
                        FROM activity_history WHERE username = %s ORDER BY activity_date DESC LIMIT 50"""
                cursor.execute(sql, (username,))
                activity_data = cursor.fetchall()
                activity_history = [
                    {
                        'date': item[0].isoformat() if hasattr(item[0], 'isoformat') else str(item[0]),
                        'module': item[1],
                        'lessons': int(item[2]),
                        'timeMinutes': int(item[3])
                    }
                    for item in activity_data
                ]

                # Obtener notificaciones
                sql = "SELECT * FROM user_notifications WHERE username = %s"
                cursor.execute(sql, (username,))
                notifications = cursor.fetchone()

                # Construir objeto de perfil completo
                full_profile = {
                    'username': profile[1],
                    'email': profile[2],
                    'fullName': profile[3] if profile[3] else profile[1],
                    'educationalLevel': profile[4] if profile[4] else 'basico',
                    'learningPreferences': json.loads(profile[5] or '[]') if profile[5] else [],
                    'profilePhoto': profile[6],
                    'notifications': {
                        'email': bool(notifications[2] if notifications and notifications[2] else True),
                        'push': bool(notifications[3] if notifications and notifications[3] else True),
                        'lessons': bool(notifications[4] if notifications and notifications[4] else True),
                        'achievements': bool(notifications[5] if notifications and notifications[5] else True)
                    },
                    'language': profile[7] if profile[7] else 'es',
                    'statistics': {
                        'lessonsCompleted': int(stats[2] if stats and stats[2] else 0),
                        'totalTimeMinutes': int(stats[3] if stats and stats[3] else 0),
                        'achievements': json.loads(stats[4] or '[]') if stats and stats[4] else [],
                        'lastActivity': stats[5].isoformat() if stats and stats[5] and hasattr(stats[5], 'isoformat') else datetime.now().isoformat(),
                        'moduleProgress': {
                            'letras': int(module_progress.get('letras', 0)),
                            'numeros': int(module_progress.get('numeros', 0)),
                            'dias': int(module_progress.get('dias', 0)),
                            'meses': int(module_progress.get('meses', 0)),
                            'palabras': int(module_progress.get('palabras', 0)),
                            'traductor': int(module_progress.get('traductor', 0))
                        },
                        'activityHistory': activity_history
                    }
                }

                return jsonify({'profile': full_profile, 'mensaje': 'Perfil encontrado', 'exito': True})

            elif action == 'getAllProfiles':
                cursor = conexion.connection.cursor()
                sql = "SELECT username FROM user_profiles"
                cursor.execute(sql)
                profiles_data = cursor.fetchall()
                profiles = []
                for row in profiles_data:
                    sql = "SELECT * FROM user_profiles WHERE username = %s"
                    cursor.execute(sql, (row[0],))
                    profile = cursor.fetchone()
                    if profile:
                        profiles.append(profile)
                return jsonify({'profiles': profiles, 'mensaje': 'Perfiles encontrados', 'exito': True})

        elif request.method == 'POST':
            data = request.json
            action = data.get('action', '')

            if action == 'saveProfile':
                profile_data = data.get('profile')
                username = profile_data['username']

                cursor = conexion.connection.cursor()
                sql = """UPDATE user_profiles SET 
                        email = %s, full_name = %s, educational_level = %s, 
                        learning_preferences = %s, profile_photo = %s, language = %s
                        WHERE username = %s"""
                cursor.execute(sql, (
                    profile_data['email'],
                    profile_data['fullName'],
                    profile_data['educationalLevel'],
                    json.dumps(profile_data.get('learningPreferences', [])),
                    profile_data.get('profilePhoto'),
                    profile_data.get('language', 'es'),
                    username
                ))
                conexion.connection.commit()

                # Actualizar estadísticas
                stats = profile_data.get('statistics', {})
                sql = """UPDATE user_statistics SET 
                        lessons_completed = %s, total_time_minutes = %s, 
                        achievements = %s, last_activity = %s
                        WHERE username = %s"""
                cursor.execute(sql, (
                    stats.get('lessonsCompleted', 0),
                    stats.get('totalTimeMinutes', 0),
                    json.dumps(stats.get('achievements', [])),
                    stats.get('lastActivity'),
                    username
                ))
                conexion.connection.commit()

                # Actualizar progreso por módulo
                module_progress = stats.get('moduleProgress', {})
                for module, progress in module_progress.items():
                    sql = """INSERT INTO module_progress (username, module_name, progress) 
                            VALUES (%s, %s, %s) 
                            ON DUPLICATE KEY UPDATE progress = %s"""
                    cursor.execute(sql, (username, module, progress, progress))
                    conexion.connection.commit()

                # Actualizar notificaciones
                notif = profile_data.get('notifications', {})
                sql = """UPDATE user_notifications SET 
                        email_notifications = %s, push_notifications = %s, 
                        lessons_notifications = %s, achievements_notifications = %s
                        WHERE username = %s"""
                cursor.execute(sql, (
                    1 if notif.get('email') else 0,
                    1 if notif.get('push') else 0,
                    1 if notif.get('lessons') else 0,
                    1 if notif.get('achievements') else 0,
                    username
                ))
                conexion.connection.commit()

                return jsonify({'mensaje': 'Perfil actualizado correctamente', 'exito': True})

            elif action == 'updateModuleProgress':
                username = data.get('username')
                module_name = data.get('moduleName')
                time_minutes = data.get('timeMinutes', 2)

                cursor = conexion.connection.cursor()
                sql = "SELECT progress FROM module_progress WHERE username = %s AND module_name = %s"
                cursor.execute(sql, (username, module_name))
                current = cursor.fetchone()
                current_progress = int(current[0]) if current else 0

                # Límites por módulo
                limits = {
                    'letras': 14, 'numeros': 6, 'dias': 4,
                    'meses': 4, 'palabras': 4, 'traductor': 999
                }
                limit = limits.get(module_name, 5)

                if current_progress < limit:
                    new_progress = current_progress + 1

                    # Actualizar progreso del módulo
                    sql = """INSERT INTO module_progress (username, module_name, progress) 
                            VALUES (%s, %s, %s) 
                            ON DUPLICATE KEY UPDATE progress = %s"""
                    cursor.execute(sql, (username, module_name, new_progress, new_progress))
                    conexion.connection.commit()

                    # Actualizar estadísticas
                    sql = """UPDATE user_statistics SET 
                            lessons_completed = lessons_completed + 1,
                            total_time_minutes = total_time_minutes + %s,
                            last_activity = NOW()
                            WHERE username = %s"""
                    cursor.execute(sql, (time_minutes, username))
                    conexion.connection.commit()

                    # Agregar al historial de actividades
                    today = datetime.now().date()
                    sql = """INSERT INTO activity_history 
                            (username, activity_date, module_name, lessons, time_minutes) 
                            VALUES (%s, %s, %s, 1, %s)
                            ON DUPLICATE KEY UPDATE 
                            lessons = lessons + 1, 
                            time_minutes = time_minutes + %s"""
                    cursor.execute(sql, (username, today, module_name, time_minutes, time_minutes))
                    conexion.connection.commit()

                    # Verificar logros
                    if new_progress >= limit:
                        achievement_map = {
                            'letras': 'master_letters',
                            'numeros': 'master_numbers',
                            'dias': 'master_days',
                            'meses': 'master_months',
                            'palabras': 'master_words',
                            'traductor': 'master_translator'
                        }
                        achievement_id = achievement_map.get(module_name)
                        
                        if achievement_id:
                            sql = "SELECT achievements FROM user_statistics WHERE username = %s"
                            cursor.execute(sql, (username,))
                            ach_data = cursor.fetchone()
                            achievements = json.loads(ach_data[0] or '[]') if ach_data and ach_data[0] else []
                            
                            if achievement_id not in achievements:
                                achievements.append(achievement_id)
                                sql = "UPDATE user_statistics SET achievements = %s WHERE username = %s"
                                cursor.execute(sql, (json.dumps(achievements), username))
                                conexion.connection.commit()

                return jsonify({'mensaje': 'Progreso actualizado', 'exito': True})

        return jsonify({'mensaje': 'Método no permitido', 'exito': False})
    except Exception as ex:
        return jsonify({'mensaje': f'Error: {str(ex)}', 'exito': False})


# ==================== ENDPOINTS DE MULTIMEDIA ====================

@app.route('/api/multimedia', methods=['GET', 'POST'])
def multimedia():
    """Manejar contenido multimedia"""
    try:
        if request.method == 'GET':
            action = request.args.get('action', 'getAll')

            if action == 'getAll':
                cursor = conexion.connection.cursor()
                sql = "SELECT * FROM multimedia ORDER BY created_at DESC"
                cursor.execute(sql)
                datos = cursor.fetchall()
                
                items = []
                for fila in datos:
                    item = {
                        'id': fila[0],
                        'title': fila[1],
                        'description': fila[2],
                        'type': fila[3],
                        'content_data': fila[4],
                        'page_location': fila[5],
                        'tags': json.loads(fila[6]) if fila[6] else [],
                        'created_at': fila[7].isoformat() if fila[7] and hasattr(fila[7], 'isoformat') else str(fila[7])
                    }
                    items.append(item)
                
                return jsonify({'items': items, 'mensaje': 'Multimedia encontrado', 'exito': True})

            elif action == 'getById':
                item_id = request.args.get('id', 0, type=int)
                cursor = conexion.connection.cursor()
                sql = "SELECT * FROM multimedia WHERE id = %s"
                cursor.execute(sql, (item_id,))
                fila = cursor.fetchone()
                
                if fila != None:
                    item = {
                        'id': fila[0],
                        'title': fila[1],
                        'description': fila[2],
                        'type': fila[3],
                        'content_data': fila[4],
                        'page_location': fila[5],
                        'tags': json.loads(fila[6]) if fila[6] else [],
                        'created_at': fila[7].isoformat() if fila[7] and hasattr(fila[7], 'isoformat') else str(fila[7])
                    }
                    return jsonify({'item': item, 'mensaje': 'Multimedia encontrado', 'exito': True})
                else:
                    return jsonify({'mensaje': 'No encontrado', 'exito': False})

        elif request.method == 'POST':
            data = request.json
            action = data.get('action', '')

            if action == 'create':
                cursor = conexion.connection.cursor()
                sql = """INSERT INTO multimedia (title, description, type, content_data, page_location, tags) 
                        VALUES (%s, %s, %s, %s, %s, %s)"""
                cursor.execute(sql, (
                    data.get('title'),
                    data.get('description'),
                    data.get('type'),
                    data.get('contentData'),
                    data.get('pageLocation'),
                    json.dumps(data.get('tags', []))
                ))
                conexion.connection.commit()
                item_id = cursor.lastrowid
                return jsonify({'id': item_id, 'mensaje': 'Multimedia creado', 'exito': True})

            elif action == 'update':
                cursor = conexion.connection.cursor()
                sql = """UPDATE multimedia SET 
                        title = %s, description = %s, type = %s, content_data = %s, 
                        page_location = %s, tags = %s WHERE id = %s"""
                cursor.execute(sql, (
                    data.get('title'),
                    data.get('description'),
                    data.get('type'),
                    data.get('contentData'),
                    data.get('pageLocation'),
                    json.dumps(data.get('tags', [])),
                    data.get('id')
                ))
                conexion.connection.commit()
                return jsonify({'mensaje': 'Actualizado correctamente', 'exito': True})

            elif action == 'delete':
                item_id = data.get('id', 0)
                cursor = conexion.connection.cursor()
                sql = "DELETE FROM multimedia WHERE id = %s"
                cursor.execute(sql, (item_id,))
                conexion.connection.commit()
                return jsonify({'mensaje': 'Eliminado correctamente', 'exito': True})

        return jsonify({'mensaje': 'Método no permitido', 'exito': False})
    except Exception as ex:
        return jsonify({'mensaje': f'Error: {str(ex)}', 'exito': False})


# ==================== ENDPOINTS DE ACCESIBILIDAD ====================

@app.route('/api/accessibility', methods=['GET', 'POST'])
def accessibility():
    """Manejar configuraciones de accesibilidad"""
    try:
        if request.method == 'GET':
            username = request.args.get('username', '')
            
            cursor = conexion.connection.cursor()
            sql = "SELECT * FROM accessibility_settings WHERE username = %s"
            cursor.execute(sql, (username,))
            settings = cursor.fetchone()
            
            if settings != None:
                return jsonify({
                    'settings': {
                        'fontSize': settings[2],
                        'theme': settings[3],
                        'highContrast': bool(settings[4])
                    },
                    'mensaje': 'Configuración encontrada',
                    'exito': True
                })
            else:
                # Retornar valores por defecto
                return jsonify({
                    'settings': {
                        'fontSize': 'medium',
                        'theme': 'light',
                        'highContrast': False
                    },
                    'mensaje': 'Configuración por defecto',
                    'exito': True
                })

        elif request.method == 'POST':
            data = request.json
            username = data.get('username')
            
            cursor = conexion.connection.cursor()
            sql = """INSERT INTO accessibility_settings 
                    (username, font_size, theme, high_contrast) 
                    VALUES (%s, %s, %s, %s)
                    ON DUPLICATE KEY UPDATE 
                    font_size = %s, theme = %s, high_contrast = %s"""
            cursor.execute(sql, (
                username,
                data.get('fontSize'),
                data.get('theme'),
                1 if data.get('highContrast') else 0,
                data.get('fontSize'),
                data.get('theme'),
                1 if data.get('highContrast') else 0
            ))
            conexion.connection.commit()
            return jsonify({'mensaje': 'Configuración guardada', 'exito': True})

        return jsonify({'mensaje': 'Método no permitido', 'exito': False})
    except Exception as ex:
        return jsonify({'mensaje': f'Error: {str(ex)}', 'exito': False})


# ==================== ENDPOINTS DE AYUDA ====================

@app.route('/api/help', methods=['GET', 'POST'])
def help():
    """Manejar solicitudes de ayuda"""
    try:
        if request.method == 'POST':
            data = request.json
            
            cursor = conexion.connection.cursor()
            sql = """INSERT INTO help_requests 
                    (username, email, full_name, request_type, subject, message) 
                    VALUES (%s, %s, %s, %s, %s, %s)"""
            cursor.execute(sql, (
                data.get('username'),
                data.get('email'),
                data.get('fullName'),
                data.get('requestType'),
                data.get('subject'),
                data.get('message')
            ))
            conexion.connection.commit()
            return jsonify({'mensaje': 'Solicitud enviada correctamente', 'exito': True})

        elif request.method == 'GET':
            cursor = conexion.connection.cursor()
            sql = "SELECT * FROM help_requests ORDER BY created_at DESC"
            cursor.execute(sql)
            datos = cursor.fetchall()
            
            requests = []
            for fila in datos:
                req = {
                    'id': fila[0],
                    'username': fila[1],
                    'email': fila[2],
                    'full_name': fila[3],
                    'request_type': fila[4],
                    'subject': fila[5],
                    'message': fila[6],
                    'created_at': fila[7].isoformat() if fila[7] and hasattr(fila[7], 'isoformat') else str(fila[7])
                }
                requests.append(req)
            
            return jsonify({'requests': requests, 'mensaje': 'Solicitudes encontradas', 'exito': True})

        return jsonify({'mensaje': 'Método no permitido', 'exito': False})
    except Exception as ex:
        return jsonify({'mensaje': f'Error: {str(ex)}', 'exito': False})


@app.route('/')
def index():
    """Ruta raíz - Información de la API"""
    return jsonify({
        'mensaje': 'API Flask HandTalk',
        'version': '1.0.0',
        'status': 'running',
        'endpoints': {
            'auth': '/api/auth',
            'profile': '/api/profile',
            'multimedia': '/api/multimedia',
            'accessibility': '/api/accessibility',
            'help': '/api/help',
            'video_feed': '/video_feed',
            'set_mode': '/set_mode (POST)',
            'get_prediction': '/get_prediction (GET)',
            'get_number_prediction': '/get_number_prediction (GET)',
            'get_month_prediction': '/get_month_prediction (GET)',
            'get_day_prediction': '/get_day_prediction (GET)',
            'get_word_prediction': '/get_word_prediction (GET)',
            'get_translator_prediction': '/get_translator_prediction (GET)',
            'next_letter': '/next_letter (POST)',
            'next_number': '/next_number (POST)',
            'next_month': '/next_month (POST)',
            'next_day': '/next_day (POST)',
            'next_word': '/next_word (POST)',
            'reset_practice': '/reset_practice (POST)',
            'reset_number_practice': '/reset_number_practice (POST)',
            'reset_month_practice': '/reset_month_practice (POST)',
            'reset_day_practice': '/reset_day_practice (POST)',
            'reset_word_practice': '/reset_word_practice (POST)'
        },
        'exito': True
    })


@app.route('/api')
def api_info():
    """Información de la API"""
    return jsonify({
        'mensaje': 'API HandTalk',
        'endpoints': {
            'auth': '/api/auth (GET, POST)',
            'profile': '/api/profile (GET, POST)',
            'multimedia': '/api/multimedia (GET, POST)',
            'accessibility': '/api/accessibility (GET, POST)',
            'help': '/api/help (GET, POST)',
            'video_feed': '/video_feed (GET) - Stream de video de la cámara',
            'set_mode': '/set_mode (POST) - Establecer modo de reconocimiento',
            'get_prediction': '/get_prediction (GET) - Obtener predicción de letra',
            'get_number_prediction': '/get_number_prediction (GET) - Obtener predicción de número',
            'get_month_prediction': '/get_month_prediction (GET) - Obtener predicción de mes',
            'get_day_prediction': '/get_day_prediction (GET) - Obtener predicción de día',
            'get_word_prediction': '/get_word_prediction (GET) - Obtener predicción de palabra',
            'get_translator_prediction': '/get_translator_prediction (GET) - Obtener predicción del traductor',
            'next_letter': '/next_letter (POST) - Avanzar a siguiente letra',
            'next_number': '/next_number (POST) - Avanzar a siguiente número',
            'next_month': '/next_month (POST) - Avanzar a siguiente mes',
            'next_day': '/next_day (POST) - Avanzar a siguiente día',
            'next_word': '/next_word (POST) - Avanzar a siguiente palabra',
            'reset_practice': '/reset_practice (POST) - Reiniciar práctica de letras',
            'reset_number_practice': '/reset_number_practice (POST) - Reiniciar práctica de números',
            'reset_month_practice': '/reset_month_practice (POST) - Reiniciar práctica de meses',
            'reset_day_practice': '/reset_day_practice (POST) - Reiniciar práctica de días',
            'reset_word_practice': '/reset_word_practice (POST) - Reiniciar práctica de palabras'
        },
        'exito': True
    })


# ==================== FUNCIONES DE DETECCIÓN DE GESTOS ====================

def detect_gesture(frame, landmarks):
    """Detectar letra en gesto de mano"""
    global model
    if model is None:
        return None
    
    try:
        h, w, _ = frame.shape
        x_coords = [lm.x * w for lm in landmarks]
        y_coords = [lm.y * h for lm in landmarks]
        center_x = (min(x_coords) + max(x_coords)) / 2
        center_y = (min(y_coords) + max(y_coords)) / 2
        width = max(x_coords) - min(x_coords)
        height = max(y_coords) - min(y_coords)
        max_dim = max(width, height) * 1.5
        
        x_min = max(0, int(center_x - max_dim / 2))
        y_min = max(0, int(center_y - max_dim / 2))
        x_max = min(w, int(center_x + max_dim / 2))
        y_max = min(h, int(center_y + max_dim / 2))
        
        if (x_max - x_min) < 50 or (y_max - y_min) < 50:
            return None
        
        hand_img = frame[y_min:y_max, x_min:x_max]
        if hand_img.size == 0:
            return None
        
        hand_img = cv2.cvtColor(hand_img, cv2.COLOR_BGR2GRAY)
        hand_img = cv2.resize(hand_img, (28, 28), interpolation=cv2.INTER_AREA)
        hand_img = hand_img.astype('float32') / 255.0
        hand_img = np.expand_dims(hand_img, axis=-1)
        hand_img = np.expand_dims(hand_img, axis=0)
        
        prediction = model.predict(hand_img, verbose=0)
        class_idx = np.argmax(prediction)
        confidence = float(prediction[0][class_idx])
        max_confidence = prediction[0].max()
        
        confidence_threshold = 0.15 if max_confidence < 0.30 else (0.25 if max_confidence < 0.50 else 0.40)
        
        if confidence > confidence_threshold and class_idx < len(class_names):
            detected_letter = class_names[class_idx]
            # Log cada 30 frames para debug
            if random.random() < 0.05:  # 5% de las veces
                print(f"🔍 Debug detect_gesture: Letra={detected_letter}, Confianza={confidence:.3f}, Umbral={confidence_threshold:.3f}, MaxConf={max_confidence:.3f}")
            return detected_letter
        else:
            if random.random() < 0.02:  # 2% de las veces cuando no detecta
                print(f"⚠ Debug detect_gesture: Confianza insuficiente. Conf={confidence:.3f}, Umbral={confidence_threshold:.3f}, Clase={class_idx}")
        return None
    except Exception as e:
        if random.random() < 0.1:  # 10% de las veces cuando hay error
            print(f"❌ Error en detect_gesture: {e}")
        return None

def detect_number(frame, landmarks):
    """Detectar número en gesto de mano"""
    global number_model
    if number_model is None:
        return None
    
    try:
        h, w, _ = frame.shape
        x_coords = [lm.x * w for lm in landmarks]
        y_coords = [lm.y * h for lm in landmarks]
        center_x = (min(x_coords) + max(x_coords)) / 2
        center_y = (min(y_coords) + max(y_coords)) / 2
        width = max(x_coords) - min(x_coords)
        height = max(y_coords) - min(y_coords)
        max_dim = max(width, height) * 1.5
        
        x_min = max(0, int(center_x - max_dim / 2))
        y_min = max(0, int(center_y - max_dim / 2))
        x_max = min(w, int(center_x + max_dim / 2))
        y_max = min(h, int(center_y + max_dim / 2))
        
        if (x_max - x_min) < 50 or (y_max - y_min) < 50:
            return None
        
        hand_img = frame[y_min:y_max, x_min:x_max]
        if hand_img.size == 0:
            return None
        
        hand_img = cv2.cvtColor(hand_img, cv2.COLOR_BGR2GRAY)
        hand_img = cv2.resize(hand_img, (28, 28), interpolation=cv2.INTER_AREA)
        hand_img = hand_img.astype('float32') / 255.0
        hand_img = np.expand_dims(hand_img, axis=-1)
        hand_img = np.expand_dims(hand_img, axis=0)
        
        prediction = number_model.predict(hand_img, verbose=0)
        class_idx = np.argmax(prediction)
        confidence = float(prediction[0][class_idx])
        max_confidence = prediction[0].max()
        
        confidence_threshold = 0.15 if max_confidence < 0.30 else (0.25 if max_confidence < 0.50 else 0.40)
        
        if confidence > confidence_threshold and class_idx < 6:
            return str(class_idx)
        return None
    except Exception as e:
        return None

def detect_month(frame, landmarks):
    """Detectar mes usando secuencia de frames"""
    global month_model, month_sequence
    if month_model is None:
        return None
    
    try:
        h, w, _ = frame.shape
        x_coords = [lm.x * w for lm in landmarks]
        y_coords = [lm.y * h for lm in landmarks]
        center_x = (min(x_coords) + max(x_coords)) / 2
        center_y = (min(y_coords) + max(y_coords)) / 2
        width = max(x_coords) - min(x_coords)
        height = max(y_coords) - min(y_coords)
        max_dim = max(width, height) * 1.5
        
        x_min = max(0, int(center_x - max_dim / 2))
        y_min = max(0, int(center_y - max_dim / 2))
        x_max = min(w, int(center_x + max_dim / 2))
        y_max = min(h, int(center_y + max_dim / 2))
        
        if (x_max - x_min) < 50 or (y_max - y_min) < 50:
            return None
        
        hand_img = frame[y_min:y_max, x_min:x_max]
        if hand_img.size == 0:
            return None
        
        hand_img = cv2.cvtColor(hand_img, cv2.COLOR_BGR2GRAY)
        hand_img = cv2.resize(hand_img, (28, 28), interpolation=cv2.INTER_AREA)
        hand_img = hand_img.astype('float32') / 255.0
        
        month_sequence.append(hand_img)
        if len(month_sequence) > SEQUENCE_LENGTH:
            month_sequence = month_sequence[-SEQUENCE_LENGTH:]
        
        if len(month_sequence) >= SEQUENCE_LENGTH:
            sequence_array = np.array(month_sequence[-SEQUENCE_LENGTH:])
            sequence_array = sequence_array.reshape(1, SEQUENCE_LENGTH, 28, 28, 1)
            
            prediction = month_model.predict(sequence_array, verbose=0)
            class_idx = np.argmax(prediction)
            confidence = float(prediction[0][class_idx])
            max_confidence = prediction[0].max()
            
            confidence_threshold = 0.15 if max_confidence < 0.30 else (0.25 if max_confidence < 0.50 else 0.40)
            
            if confidence > confidence_threshold and class_idx < len(available_months):
                return available_months[class_idx]
        
        return None
    except Exception as e:
        return None

def detect_day(frame, landmarks):
    """Detectar día usando secuencia de frames"""
    global day_model, day_sequence
    if day_model is None:
        return None
    
    try:
        h, w, _ = frame.shape
        x_coords = [lm.x * w for lm in landmarks]
        y_coords = [lm.y * h for lm in landmarks]
        center_x = (min(x_coords) + max(x_coords)) / 2
        center_y = (min(y_coords) + max(y_coords)) / 2
        width = max(x_coords) - min(x_coords)
        height = max(y_coords) - min(y_coords)
        max_dim = max(width, height) * 1.5
        
        x_min = max(0, int(center_x - max_dim / 2))
        y_min = max(0, int(center_y - max_dim / 2))
        x_max = min(w, int(center_x + max_dim / 2))
        y_max = min(h, int(center_y + max_dim / 2))
        
        if (x_max - x_min) < 50 or (y_max - y_min) < 50:
            return None
        
        hand_img = frame[y_min:y_max, x_min:x_max]
        if hand_img.size == 0:
            return None
        
        hand_img = cv2.cvtColor(hand_img, cv2.COLOR_BGR2GRAY)
        hand_img = cv2.resize(hand_img, (28, 28), interpolation=cv2.INTER_AREA)
        hand_img = hand_img.astype('float32') / 255.0
        
        day_sequence.append(hand_img)
        if len(day_sequence) > SEQUENCE_LENGTH:
            day_sequence = day_sequence[-SEQUENCE_LENGTH:]
        
        if len(day_sequence) >= SEQUENCE_LENGTH:
            sequence_array = np.array(day_sequence[-SEQUENCE_LENGTH:])
            sequence_array = sequence_array.reshape(1, SEQUENCE_LENGTH, 28, 28, 1)
            
            prediction = day_model.predict(sequence_array, verbose=0)
            class_idx = np.argmax(prediction)
            confidence = float(prediction[0][class_idx])
            max_confidence = prediction[0].max()
            
            confidence_threshold = 0.15 if max_confidence < 0.30 else (0.25 if max_confidence < 0.50 else 0.40)
            
            if confidence > confidence_threshold and class_idx < len(available_days):
                return available_days[class_idx]
        
        return None
    except Exception as e:
        return None

def detect_word(frame, all_hand_landmarks):
    """Detectar palabra usando secuencia de frames (1 o 2 manos)"""
    global word_model, word_sequence
    if word_model is None or len(all_hand_landmarks) < 1:
        return None
    
    try:
        h, w, _ = frame.shape
        all_x_coords = []
        all_y_coords = []
        
        for landmarks in all_hand_landmarks:
            x_coords = [lm.x * w for lm in landmarks]
            y_coords = [lm.y * h for lm in landmarks]
            all_x_coords.extend(x_coords)
            all_y_coords.extend(y_coords)
        
        if len(all_x_coords) == 0:
            return None
        
        min_x, max_x = min(all_x_coords), max(all_x_coords)
        min_y, max_y = min(all_y_coords), max(all_y_coords)
        center_x = (min_x + max_x) / 2
        center_y = (min_y + max_y) / 2
        width = max_x - min_x
        height = max_y - min_y
        max_dim = max(width, height) * 1.6
        
        x_min = max(0, int(center_x - max_dim / 2))
        y_min = max(0, int(center_y - max_dim / 2))
        x_max = min(w, int(center_x + max_dim / 2))
        y_max = min(h, int(center_y + max_dim / 2))
        
        if (x_max - x_min) < 80 or (y_max - y_min) < 80:
            return None
        
        hands_img = frame[y_min:y_max, x_min:x_max]
        if hands_img.size == 0:
            return None
        
        hands_img = cv2.cvtColor(hands_img, cv2.COLOR_BGR2GRAY)
        hands_img = cv2.resize(hands_img, (28, 28), interpolation=cv2.INTER_AREA)
        hands_img = hands_img.astype('float32') / 255.0
        
        word_sequence.append(hands_img)
        if len(word_sequence) > SEQUENCE_LENGTH:
            word_sequence = word_sequence[-SEQUENCE_LENGTH:]
        
        if len(word_sequence) >= SEQUENCE_LENGTH:
            sequence_array = np.array(word_sequence[-SEQUENCE_LENGTH:])
            sequence_array = sequence_array.reshape(1, SEQUENCE_LENGTH, 28, 28, 1)
            
            prediction = word_model.predict(sequence_array, verbose=0)
            class_idx = np.argmax(prediction)
            confidence = float(prediction[0][class_idx])
            max_confidence = prediction[0].max()
            
            confidence_threshold = 0.15 if max_confidence < 0.30 else (0.25 if max_confidence < 0.50 else 0.40)
            
            if confidence > confidence_threshold and class_idx < len(available_words):
                return available_words[class_idx]
        
        return None
    except Exception as e:
        return None

def detect_all_gestures(frame, landmarks, all_hand_landmarks=None):
    """Detectar gesto usando todos los modelos disponibles"""
    global translator_sequence
    results = []
    
    if model is not None:
        gesture = detect_gesture(frame, landmarks)
        if gesture:
            results.append(('Letra', gesture))
    
    if number_model is not None:
        number = detect_number(frame, landmarks)
        if number:
            results.append(('Número', number))
    
    if word_model is not None and all_hand_landmarks is not None and len(all_hand_landmarks) >= 1:
        try:
            word = detect_word(frame, all_hand_landmarks)
            if word:
                results.append(('Palabra', word))
        except:
            pass
    
    if month_model is not None:
        try:
            h, w, _ = frame.shape
            x_coords = [lm.x * w for lm in landmarks]
            y_coords = [lm.y * h for lm in landmarks]
            center_x = (min(x_coords) + max(x_coords)) / 2
            center_y = (min(y_coords) + max(y_coords)) / 2
            width = max(x_coords) - min(x_coords)
            height = max(y_coords) - min(y_coords)
            max_dim = max(width, height) * 1.5
            x_min = max(0, int(center_x - max_dim / 2))
            y_min = max(0, int(center_y - max_dim / 2))
            x_max = min(w, int(center_x + max_dim / 2))
            y_max = min(h, int(center_y + max_dim / 2))
            
            if (x_max - x_min) >= 50 and (y_max - y_min) >= 50:
                hand_img = frame[y_min:y_max, x_min:x_max]
                if hand_img.size > 0:
                    hand_img = cv2.cvtColor(hand_img, cv2.COLOR_BGR2GRAY)
                    hand_img = cv2.resize(hand_img, (28, 28), interpolation=cv2.INTER_AREA)
                    hand_img = hand_img.astype('float32') / 255.0
                    translator_sequence.append(hand_img)
                    
                    if len(translator_sequence) > SEQUENCE_LENGTH:
                        translator_sequence = translator_sequence[-SEQUENCE_LENGTH:]
                    
                    if len(translator_sequence) >= SEQUENCE_LENGTH:
                        sequence_array = np.array(translator_sequence[-SEQUENCE_LENGTH:])
                        sequence_array = sequence_array.reshape(1, SEQUENCE_LENGTH, 28, 28, 1)
                        prediction = month_model.predict(sequence_array, verbose=0)
                        class_idx = np.argmax(prediction)
                        confidence = float(prediction[0][class_idx])
                        max_confidence = prediction[0].max()
                        confidence_threshold = 0.15 if max_confidence < 0.30 else (0.25 if max_confidence < 0.50 else 0.40)
                        
                        if confidence > confidence_threshold and class_idx < len(available_months):
                            results.append(('Mes', available_months[class_idx]))
        except:
            pass
    
    if day_model is not None and len(translator_sequence) >= SEQUENCE_LENGTH:
        try:
            sequence_array = np.array(translator_sequence[-SEQUENCE_LENGTH:])
            sequence_array = sequence_array.reshape(1, SEQUENCE_LENGTH, 28, 28, 1)
            prediction = day_model.predict(sequence_array, verbose=0)
            class_idx = np.argmax(prediction)
            confidence = float(prediction[0][class_idx])
            max_confidence = prediction[0].max()
            confidence_threshold = 0.15 if max_confidence < 0.30 else (0.25 if max_confidence < 0.50 else 0.40)
            
            if confidence > confidence_threshold and class_idx < len(available_days):
                results.append(('Día', available_days[class_idx]))
        except:
            pass
    
    if results:
        priority_order = ['Letra', 'Número', 'Palabra', 'Mes', 'Día']
        for priority in priority_order:
            for result_type, result_value in results:
                if result_type == priority:
                    return f"{result_type}: {result_value}"
        return f"{results[0][0]}: {results[0][1]}"
    
    return None


# ==================== ENDPOINT DE VIDEO FEED ====================

def generate_frames():
    """Generar frames de video desde la cámara con reconocimiento de gestos"""
    global camera, current_prediction, letter_detected, current_number_prediction, number_detected
    global current_month_prediction, month_detected, month_sequence, is_recording_month
    global current_day_prediction, day_detected, day_sequence, is_recording_day
    global current_word_prediction, word_detected, word_sequence, is_recording_word, mode
    global translator_prediction, translator_sequence, no_detection_count
    
    print("🎥 Iniciando captura de video...")
    
    # Intentar abrir la cámara si no está abierta
    if camera is None or not camera.isOpened():
        for camera_index in range(5):
            camera = cv2.VideoCapture(camera_index)
            if camera.isOpened():
                camera.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
                camera.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
                print(f"✓ Cámara abierta en índice {camera_index}")
                break
    
    if camera is None or not camera.isOpened():
        error_frame = np.zeros((480, 640, 3), dtype=np.uint8)
        cv2.putText(error_frame, "Camera not available", (150, 220), 
                   cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 255), 2)
        cv2.putText(error_frame, "Check camera connection", (120, 260), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        ret, buffer = cv2.imencode('.jpg', error_frame)
        if ret:
            frame_bytes = buffer.tobytes()
            while True:
                yield (b'--frame\r\n'
                       b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
        return
    
    if model is None:
        print("⚠⚠⚠ ADVERTENCIA CRÍTICA: Modelo NO está disponible")
        print("   El reconocimiento de letras no funcionará hasta que se cargue el modelo.")
        current_prediction = "ERROR: Modelo no disponible"
    else:
        print(f"✓ Modelo de letras cargado y listo")
    
    if not MEDIAPIPE_AVAILABLE:
        print("⚠⚠⚠ ADVERTENCIA CRÍTICA: MediaPipe NO está disponible")
        print("   Instala con: pip install mediapipe==0.10.14")
    elif hands is None:
        print("⚠⚠⚠ ADVERTENCIA CRÍTICA: MediaPipe Hands NO está inicializado")
    else:
        print(f"✓ MediaPipe Hands inicializado correctamente")
    
    print(f"📹 Stream de video iniciado - Modo actual: {mode}")
    print(f"💡 Consejos para mejor detección:")
    print(f"   - Buena iluminación (evita sombras)")
    print(f"   - Mano completamente visible en el frame")
    print(f"   - Fondo uniforme y contrastante")
    print(f"   - Distancia de 30-60 cm de la cámara")
    print(f"   - Mano abierta y bien posicionada")
    frame_count = 0
    no_detection_count = 0  # Inicializar contador (ya declarado como global arriba)
    
    while True:
        success, frame = camera.read()
        if not success:
            break
        
        frame = cv2.flip(frame, 1)
        
        # Solo procesar reconocimiento si MediaPipe está disponible
        if hands is not None and MEDIAPIPE_AVAILABLE:
            rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            
            # Verificar que el frame tenga el formato correcto
            if rgb_frame.shape[2] != 3:
                print(f"⚠ ERROR: Frame tiene {rgb_frame.shape[2]} canales, esperado 3")
            
            results = hands.process(rgb_frame)
            
            # Log de diagnóstico más frecuente (cada 100 frames ~3 segundos)
            if frame_count % 100 == 0:
                num_hands = len(results.multi_hand_landmarks) if results.multi_hand_landmarks else 0
                frame_info = f"Frame {frame_count}: {frame.shape[1]}x{frame.shape[0]}, RGB: {rgb_frame.shape}"
                print(f"🔍 {frame_info}, Manos={num_hands}, Modo={mode}, Modelo={'✓' if model is not None else '✗'}")
                
                # Mostrar información de detección en el frame
                h, w = frame.shape[:2]
                cv2.putText(frame, f"Frame: {frame_count}", (w-150, 30), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
                cv2.putText(frame, f"Manos: {num_hands}", (w-150, 50), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0) if num_hands > 0 else (0, 0, 255), 1)
                
                if num_hands == 0:
                    print("   ⚠ No se detectan manos. Verifica:")
                    print("      - Iluminación adecuada")
                    print("      - Mano completamente visible")
                    print("      - Fondo contrastante")
                    print("      - Distancia apropiada (30-60 cm de la cámara)")
                    # Mostrar información de diagnóstico en el frame
                    cv2.putText(frame, "DIAGNOSTICO:", (w-200, 80), 
                               cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 0), 1)
                    cv2.putText(frame, "MediaPipe: ACTIVO", (w-200, 100), 
                               cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 255, 0), 1)
                    cv2.putText(frame, "Frame OK", (w-200, 120), 
                               cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 255, 0), 1)
            
            if results.multi_hand_landmarks:
                # Indicador visual de que se detectó mano
                no_detection_count = 0  # Resetear contador cuando se detecta
                num_hands_detected = len(results.multi_hand_landmarks)
                h, w = frame.shape[:2]
                cv2.putText(frame, f"Mano detectada! ({num_hands_detected})", (10, 30), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
                
                for hand_landmarks in results.multi_hand_landmarks:
                    if mp_drawing is not None:
                        mp_drawing.draw_landmarks(frame, hand_landmarks, mp_hands.HAND_CONNECTIONS)
                    landmarks = hand_landmarks.landmark
                    
                    if mode == 'translator':
                        all_hand_landmarks = [hand_landmarks.landmark for hand_landmarks in results.multi_hand_landmarks] if results.multi_hand_landmarks else None
                        detected = detect_all_gestures(frame, landmarks, all_hand_landmarks)
                        if detected:
                            translator_prediction = detected
                        else:
                            translator_prediction = "Mano detectada, procesando..."
                    elif mode == 'days':
                        if day_detected:
                            if current_day_index < len(available_days):
                                target_day = available_days[current_day_index]
                                current_day_prediction = f"Día: {target_day} ✓"
                            is_recording_day = False
                            continue
                        
                        is_recording_day = True
                        detected = detect_day(frame, landmarks)
                        if detected:
                            current_day_prediction = f"Día: {detected}"
                            if current_day_index < len(available_days):
                                target_day = available_days[current_day_index]
                                if detected == target_day:
                                    day_detected = True
                                    current_day_prediction = f"Día: {detected} ✓"
                                    is_recording_day = False
                        else:
                            current_day_prediction = "Grabando video..."
                    elif mode == 'words':
                        if word_detected:
                            if current_word_index < len(available_words):
                                target_word = available_words[current_word_index]
                                current_word_prediction = f"Palabra: {target_word} ✓"
                            is_recording_word = False
                            continue
                        
                        num_hands = len(results.multi_hand_landmarks) if results.multi_hand_landmarks else 0
                        if num_hands < 1:
                            current_word_prediction = "Esperando mano(s)..."
                            is_recording_word = False
                            word_sequence = []
                            continue
                        
                        is_recording_word = True
                        all_hand_landmarks = [hand_landmarks.landmark for hand_landmarks in results.multi_hand_landmarks]
                        detected = detect_word(frame, all_hand_landmarks)
                        if detected:
                            current_word_prediction = f"Palabra: {detected}"
                            if current_word_index < len(available_words):
                                target_word = available_words[current_word_index]
                                if detected == target_word:
                                    word_detected = True
                                    current_word_prediction = f"Palabra: {detected} ✓"
                                    is_recording_word = False
                        else:
                            current_word_prediction = "Grabando video..."
                    elif mode == 'months':
                        if month_detected:
                            if current_month_index < len(available_months):
                                target_month = available_months[current_month_index]
                                current_month_prediction = f"Mes: {target_month} ✓"
                            is_recording_month = False
                            continue
                        
                        is_recording_month = True
                        detected = detect_month(frame, landmarks)
                        if detected:
                            current_month_prediction = f"Mes: {detected}"
                            if current_month_index < len(available_months):
                                target_month = available_months[current_month_index]
                                if detected == target_month:
                                    month_detected = True
                                    current_month_prediction = f"Mes: {detected} ✓"
                                    is_recording_month = False
                        else:
                            current_month_prediction = "Grabando video..."
                    elif mode == 'numbers':
                        if number_detected:
                            if current_number_index < len(available_numbers):
                                target_number = available_numbers[current_number_index]
                                current_number_prediction = f"Número: {target_number} ✓"
                            continue
                        
                        detected = detect_number(frame, landmarks)
                        if detected:
                            current_number_prediction = f"Número: {detected}"
                            if current_number_index < len(available_numbers):
                                target_number = available_numbers[current_number_index]
                                if detected == target_number:
                                    number_detected = True
                                    current_number_prediction = f"Número: {detected} ✓"
                        else:
                            current_number_prediction = "Mano detectada, procesando..."
                    else:  # mode == 'letters'
                        if letter_detected:
                            if current_letter_index < len(available_letters):
                                target_letter = available_letters[current_letter_index]
                                current_prediction = f"Letra: {target_letter} ✓"
                            continue
                        
                        gesture = detect_gesture(frame, landmarks)
                        if gesture:
                            current_prediction = f"Letra: {gesture}"
                            if current_letter_index < len(available_letters):
                                target_letter = available_letters[current_letter_index]
                                if gesture == target_letter:
                                    letter_detected = True
                                    current_prediction = f"Letra: {gesture} ✓"
                        else:
                            current_prediction = "Mano detectada, procesando..."
            else:
                # No se detectó mano - Agregar feedback visual
                no_detection_count += 1
                h, w = frame.shape[:2]
                
                # Cambiar color según tiempo sin detección
                if no_detection_count > 300:  # ~10 segundos sin detección
                    color = (0, 0, 255)  # Rojo
                    msg = "No se detecta mano - Verifica configuracion"
                elif no_detection_count > 100:  # ~3 segundos
                    color = (0, 165, 255)  # Naranja
                    msg = "Esperando deteccion de mano..."
                else:
                    color = (255, 255, 0)  # Amarillo
                    msg = "Buscando mano..."
                
                # Mensaje principal
                cv2.putText(frame, msg, (10, 30), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.7, color, 2)
                
                # Información de diagnóstico
                cv2.putText(frame, f"Frames sin deteccion: {no_detection_count}", (10, 60), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
                cv2.putText(frame, "Consejos:", (10, 85), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
                cv2.putText(frame, "- Buena iluminacion (sin sombras)", (10, 110), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (200, 200, 200), 1)
                cv2.putText(frame, "- Mano visible y completa", (10, 130), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (200, 200, 200), 1)
                cv2.putText(frame, "- Fondo uniforme y contrastante", (10, 150), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (200, 200, 200), 1)
                cv2.putText(frame, "- Distancia 30-60 cm de la camara", (10, 170), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (200, 200, 200), 1)
                cv2.putText(frame, "- Mano abierta, palma hacia la camara", (10, 190), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (200, 200, 200), 1)
                
                # Indicador de estado de MediaPipe
                mp_status = "MediaPipe: ACTIVO" if (hands is not None and MEDIAPIPE_AVAILABLE) else "MediaPipe: ERROR"
                mp_color = (0, 255, 0) if (hands is not None and MEDIAPIPE_AVAILABLE) else (0, 0, 255)
                cv2.putText(frame, mp_status, (w-250, h-20), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, mp_color, 1)
                
                if mode == 'translator':
                    translator_prediction = "Esperando mano..."
                    translator_sequence = []
                elif mode == 'days':
                    if not day_detected:
                        current_day_prediction = "Esperando mano..."
                        is_recording_day = False
                        day_sequence = []
                elif mode == 'words':
                    if not word_detected:
                        current_word_prediction = "Esperando mano(s)..."
                        is_recording_word = False
                        word_sequence = []
                elif mode == 'months':
                    if not month_detected:
                        current_month_prediction = "Esperando mano..."
                        is_recording_month = False
                        month_sequence = []
                elif mode == 'numbers':
                    if not number_detected:
                        current_number_prediction = "Esperando mano..."
                else:  # mode == 'letters'
                    if not letter_detected:
                        current_prediction = "Esperando mano..."
        else:
            # MediaPipe no disponible o hands es None
            if frame_count % 300 == 0:  # Cada ~10 segundos
                if not MEDIAPIPE_AVAILABLE:
                    print("⚠ MediaPipe no está disponible - El reconocimiento de gestos no funcionará")
                    print("   Instala con: pip install mediapipe==0.10.14")
                elif hands is None:
                    print("⚠ MediaPipe Hands no está inicializado")
                current_prediction = "ERROR: MediaPipe no disponible"
        
        frame_count += 1
        
        ret, buffer = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
        if not ret:
            continue
        
        frame_bytes = buffer.tobytes()
        yield (b'--frame\r\n'
               b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')


@app.route('/video_feed')
def video_feed():
    """Endpoint para el stream de video de la cámara"""
    return Response(
        generate_frames(), 
        mimetype='multipart/x-mixed-replace; boundary=frame',
        headers={
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0',
            'Connection': 'keep-alive'
        }
    )


# ==================== ENDPOINTS DE RECONOCIMIENTO DE GESTOS ====================

@app.route('/set_mode', methods=['POST'])
def set_mode():
    """Establecer modo de reconocimiento"""
    global mode, number_sequence, month_sequence, day_sequence, translator_sequence
    global letter_detected, number_detected, month_detected, day_detected, word_detected
    global current_prediction, current_number_prediction, current_month_prediction
    global current_day_prediction, current_word_prediction
    
    data = request.get_json()
    new_mode = data.get('mode', 'letters')
    old_mode = mode
    
    if new_mode == 'numbers':
        mode = 'numbers'
        number_sequence = []
        number_detected = False
        current_number_prediction = "Esperando gesto..."
    elif new_mode == 'months':
        mode = 'months'
        month_sequence = []
        month_detected = False
        current_month_prediction = "Esperando gesto..."
    elif new_mode == 'days':
        mode = 'days'
        day_sequence = []
        day_detected = False
        current_day_prediction = "Esperando gesto..."
    elif new_mode == 'words':
        mode = 'words'
        word_sequence = []
        word_detected = False
        current_word_prediction = "Esperando gesto..."
    elif new_mode == 'translator':
        mode = 'translator'
        translator_sequence = []
        translator_prediction = "Esperando detección..."
    else:
        mode = 'letters'
        letter_detected = False
        current_prediction = "Esperando gesto..."
    
    print(f"🔄 Modo cambiado: {old_mode} → {mode}")
    return jsonify({"success": True, "mode": mode})

@app.route('/get_prediction')
def get_prediction():
    """Obtener predicción de letra actual"""
    global letter_detected
    
    detected_letter = None
    if current_prediction.startswith("Letra: "):
        detected_letter = current_prediction.split(": ")[1].replace(" ✓", "")
    
    target_letter = None
    if current_letter_index < len(available_letters):
        target_letter = available_letters[current_letter_index]
    
    if detected_letter and target_letter:
        if detected_letter == target_letter:
            letter_detected = True
    
    # Debug: Log cada 10 requests
    import random
    if random.random() < 0.1:
        print(f"🔍 get_prediction: detected={detected_letter}, target={target_letter}, match={detected_letter == target_letter if detected_letter and target_letter else False}, mode={mode}")
    
    return jsonify({
        "prediction": current_prediction,
        "detected_letter": detected_letter,
        "target_letter": target_letter,
        "letter_detected": letter_detected,
        "current_index": current_letter_index,
        "total_letters": len(available_letters),
        "progress": f"{current_letter_index + 1}/{len(available_letters)}",
        "mode": mode,
        "model_available": model is not None,
        "mediapipe_available": MEDIAPIPE_AVAILABLE and hands is not None
    })

@app.route('/next_letter', methods=['POST'])
def next_letter():
    """Avanzar a la siguiente letra"""
    global current_letter_index, letter_detected, current_prediction
    if current_letter_index < len(available_letters) - 1:
        current_letter_index += 1
        letter_detected = False
        current_prediction = "Esperando gesto..."
        return jsonify({
            "success": True,
            "current_index": current_letter_index,
            "target_letter": available_letters[current_letter_index],
            "progress": f"{current_letter_index + 1}/{len(available_letters)}"
        })
    else:
        return jsonify({
            "success": True,
            "completed": True,
            "message": "¡Felicidades! Has completado todo el abecedario."
        })

@app.route('/reset_practice', methods=['POST'])
def reset_practice():
    """Reiniciar práctica de letras"""
    global current_letter_index, letter_detected, current_prediction
    current_letter_index = 0
    letter_detected = False
    current_prediction = "Esperando gesto..."
    return jsonify({
        "success": True,
        "current_index": current_letter_index,
        "target_letter": available_letters[current_letter_index],
        "progress": f"{current_letter_index + 1}/{len(available_letters)}"
    })

@app.route('/get_number_prediction')
def get_number_prediction():
    """Obtener predicción de número actual"""
    global number_detected
    
    detected_number = None
    if current_number_prediction.startswith("Número: "):
        detected_number = current_number_prediction.split(": ")[1].replace(" ✓", "")
    
    target_number = None
    if current_number_index < len(available_numbers):
        target_number = available_numbers[current_number_index]
    
    if detected_number and target_number:
        if detected_number == target_number:
            number_detected = True
    
    return jsonify({
        "prediction": current_number_prediction,
        "detected_number": detected_number,
        "target_number": target_number,
        "number_detected": number_detected,
        "current_index": current_number_index,
        "total_numbers": len(available_numbers),
        "progress": f"{current_number_index + 1}/{len(available_numbers)}"
    })

@app.route('/next_number', methods=['POST'])
def next_number():
    """Avanzar al siguiente número"""
    global current_number_index, number_detected, current_number_prediction
    if current_number_index < len(available_numbers) - 1:
        current_number_index += 1
        number_detected = False
        current_number_prediction = "Esperando gesto..."
        return jsonify({
            "success": True,
            "current_index": current_number_index,
            "target_number": available_numbers[current_number_index],
            "progress": f"{current_number_index + 1}/{len(available_numbers)}"
        })
    else:
        return jsonify({
            "success": True,
            "completed": True,
            "message": "¡Felicidades! Has completado todos los números del 0 al 5."
        })

@app.route('/reset_number_practice', methods=['POST'])
def reset_number_practice():
    """Reiniciar práctica de números"""
    global current_number_index, number_detected, current_number_prediction
    current_number_index = 0
    number_detected = False
    current_number_prediction = "Esperando gesto..."
    return jsonify({
        "success": True,
        "current_index": current_number_index,
        "target_number": available_numbers[current_number_index],
        "progress": f"{current_number_index + 1}/{len(available_numbers)}"
    })

@app.route('/get_month_prediction')
def get_month_prediction():
    """Obtener predicción de mes actual"""
    global month_detected, is_recording_month
    
    detected_month = None
    if current_month_prediction.startswith("Mes: "):
        detected_month = current_month_prediction.split(": ")[1].replace(" ✓", "")
    
    target_month = None
    if current_month_index < len(available_months):
        target_month = available_months[current_month_index]
    
    if detected_month and target_month:
        if detected_month == target_month:
            month_detected = True
    
    return jsonify({
        "prediction": current_month_prediction,
        "detected_month": detected_month,
        "target_month": target_month,
        "month_detected": month_detected,
        "current_index": current_month_index,
        "total_months": len(available_months),
        "progress": f"{current_month_index + 1}/{len(available_months)}",
        "recording": is_recording_month
    })

@app.route('/next_month', methods=['POST'])
def next_month():
    """Avanzar al siguiente mes"""
    global current_month_index, month_detected, current_month_prediction, month_sequence
    if current_month_index < len(available_months) - 1:
        current_month_index += 1
        month_detected = False
        current_month_prediction = "Esperando gesto..."
        month_sequence = []
        return jsonify({
            "success": True,
            "current_index": current_month_index,
            "target_month": available_months[current_month_index],
            "progress": f"{current_month_index + 1}/{len(available_months)}"
        })
    else:
        return jsonify({
            "success": True,
            "completed": True,
            "message": "¡Felicidades! Has completado todos los meses."
        })

@app.route('/reset_month_practice', methods=['POST'])
def reset_month_practice():
    """Reiniciar práctica de meses"""
    global current_month_index, month_detected, current_month_prediction, month_sequence
    current_month_index = 0
    month_detected = False
    current_month_prediction = "Esperando gesto..."
    month_sequence = []
    return jsonify({
        "success": True,
        "current_index": current_month_index,
        "target_month": available_months[current_month_index],
        "progress": f"{current_month_index + 1}/{len(available_months)}"
    })

@app.route('/get_day_prediction')
def get_day_prediction():
    """Obtener predicción de día actual"""
    global day_detected, is_recording_day
    
    detected_day = None
    if current_day_prediction.startswith("Día: "):
        detected_day = current_day_prediction.split(": ")[1].replace(" ✓", "")
    
    target_day = None
    if current_day_index < len(available_days):
        target_day = available_days[current_day_index]
    
    if detected_day and target_day:
        if detected_day == target_day:
            day_detected = True
    
    return jsonify({
        "prediction": current_day_prediction,
        "detected_day": detected_day,
        "target_day": target_day,
        "day_detected": day_detected,
        "current_index": current_day_index,
        "total_days": len(available_days),
        "progress": f"{current_day_index + 1}/{len(available_days)}",
        "recording": is_recording_day
    })

@app.route('/next_day', methods=['POST'])
def next_day():
    """Avanzar al siguiente día"""
    global current_day_index, day_detected, current_day_prediction, day_sequence
    if current_day_index < len(available_days) - 1:
        current_day_index += 1
        day_detected = False
        current_day_prediction = "Esperando gesto..."
        day_sequence = []
        return jsonify({
            "success": True,
            "current_index": current_day_index,
            "target_day": available_days[current_day_index],
            "progress": f"{current_day_index + 1}/{len(available_days)}"
        })
    else:
        return jsonify({
            "success": True,
            "completed": True,
            "message": "¡Felicidades! Has completado todos los días (lunes-jueves)."
        })

@app.route('/reset_day_practice', methods=['POST'])
def reset_day_practice():
    """Reiniciar práctica de días"""
    global current_day_index, day_detected, current_day_prediction, day_sequence
    current_day_index = 0
    day_detected = False
    current_day_prediction = "Esperando gesto..."
    day_sequence = []
    return jsonify({
        "success": True,
        "current_index": current_day_index,
        "target_day": available_days[current_day_index],
        "progress": f"{current_day_index + 1}/{len(available_days)}"
    })

@app.route('/get_word_prediction')
def get_word_prediction():
    """Obtener predicción de palabra actual"""
    global word_detected, is_recording_word
    
    detected_word = None
    if current_word_prediction.startswith("Palabra: "):
        detected_word = current_word_prediction.split(": ")[1].replace(" ✓", "")
    
    target_word = None
    if current_word_index < len(available_words):
        target_word = available_words[current_word_index]
    
    if detected_word and target_word:
        if detected_word == target_word:
            word_detected = True
    
    return jsonify({
        "prediction": current_word_prediction,
        "detected_word": detected_word,
        "target_word": target_word,
        "word_detected": word_detected,
        "current_index": current_word_index,
        "total_words": len(available_words),
        "progress": f"{current_word_index + 1}/{len(available_words)}",
        "recording": is_recording_word
    })

@app.route('/next_word', methods=['POST'])
def next_word():
    """Avanzar a la siguiente palabra"""
    global current_word_index, word_detected, current_word_prediction, word_sequence
    if current_word_index < len(available_words) - 1:
        current_word_index += 1
        word_detected = False
        current_word_prediction = "Esperando gesto..."
        word_sequence = []
        return jsonify({
            "success": True,
            "current_index": current_word_index,
            "target_word": available_words[current_word_index],
            "progress": f"{current_word_index + 1}/{len(available_words)}"
        })
    else:
        return jsonify({
            "success": True,
            "completed": True,
            "message": "¡Felicidades! Has completado todas las palabras y expresiones."
        })

@app.route('/reset_word_practice', methods=['POST'])
def reset_word_practice():
    """Reiniciar práctica de palabras"""
    global current_word_index, word_detected, current_word_prediction, word_sequence
    current_word_index = 0
    word_detected = False
    current_word_prediction = "Esperando gesto..."
    word_sequence = []
    return jsonify({
        "success": True,
        "current_index": current_word_index,
        "target_word": available_words[current_word_index],
        "progress": f"{current_word_index + 1}/{len(available_words)}"
    })

@app.route('/get_translator_prediction')
def get_translator_prediction():
    """Obtener predicción del traductor"""
    return jsonify({
        "prediction": translator_prediction
    })

@app.route('/diagnostic')
def diagnostic():
    """Endpoint de diagnóstico del sistema"""
    global camera, hands, model, MEDIAPIPE_AVAILABLE
    
    camera_status = "OK" if (camera is not None and camera.isOpened()) else "ERROR"
    mediapipe_status = "OK" if (MEDIAPIPE_AVAILABLE and hands is not None) else "ERROR"
    model_status = "OK" if model is not None else "ERROR"
    
    return jsonify({
        "camera": {
            "status": camera_status,
            "opened": camera.isOpened() if camera is not None else False
        },
        "mediapipe": {
            "status": mediapipe_status,
            "available": MEDIAPIPE_AVAILABLE,
            "hands_initialized": hands is not None,
            "config": {
                "min_detection_confidence": 0.3,
                "min_tracking_confidence": 0.3,
                "model_complexity": 1
            } if hands is not None else None
        },
        "model": {
            "status": model_status,
            "loaded": model is not None
        },
        "mode": mode,
        "no_detection_count": no_detection_count
    })


def pagina_no_encontrada(error):
    """Manejar error 404"""
    return jsonify({
        'mensaje': 'La página que intentas buscar no existe',
        'exito': False,
        'endpoints_disponibles': [
            '/api/auth',
            '/api/profile',
            '/api/multimedia',
            '/api/accessibility',
            '/api/help',
            '/video_feed',
            '/set_mode',
            '/get_prediction',
            '/get_number_prediction',
            '/get_month_prediction',
            '/get_day_prediction',
            '/get_word_prediction',
            '/get_translator_prediction',
            '/next_letter',
            '/next_number',
            '/next_month',
            '/next_day',
            '/next_word',
            '/reset_practice',
            '/reset_number_practice',
            '/reset_month_practice',
            '/reset_day_practice',
            '/reset_word_practice'
        ]
    }), 404


if __name__ == '__main__':
    app.config.from_object(config['development'])
    app.register_error_handler(404, pagina_no_encontrada)
    app.run(host='0.0.0.0', port=5000)
