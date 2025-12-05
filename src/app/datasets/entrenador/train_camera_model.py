"""
Script para reentrenar el modelo con las imágenes capturadas de la cámara.
"""
import os
import sys

# Verificar dependencias antes de importar
def check_dependencies():
    """Verificar que todas las dependencias estén instaladas correctamente"""
    missing_deps = []
    errors = []
    
    # Verificar OpenCV
    try:
        import cv2
    except ImportError:
        missing_deps.append("opencv-python")
    
    # Verificar NumPy
    try:
        import numpy as np
    except ImportError:
        missing_deps.append("numpy")
    
    # Verificar scikit-learn
    try:
        import sklearn
    except ImportError:
        missing_deps.append("scikit-learn")
    
    # Verificar pandas
    try:
        import pandas as pd
    except ImportError:
        missing_deps.append("pandas")
    
    # Verificar TensorFlow (más detallado)
    try:
        import tensorflow as tf
        # Verificar que TensorFlow esté funcionando correctamente
        try:
            _ = tf.__version__
        except Exception as e:
            errors.append(f"TensorFlow está instalado pero no funciona correctamente: {e}")
    except ImportError as e:
        missing_deps.append("tensorflow")
        errors.append(f"Error al importar TensorFlow: {e}")
    except ModuleNotFoundError as e:
        if "tensorflow.python" in str(e):
            # Detectar si es problema de rutas largas en Windows
            is_windows = sys.platform.startswith('win')
            long_path_error_msg = ""
            
            if is_windows:
                long_path_error_msg = (
                    "\n  ⚠️  PROBLEMA ESPECÍFICO DE WINDOWS - RUTAS LARGAS:\n"
                    "  Si recibiste un error 'No such file or directory' con rutas muy largas,\n"
                    "  esto se debe a que Windows no tiene habilitado el soporte para rutas largas.\n\n"
                    "  SOLUCIONES (en orden de preferencia):\n\n"
                    "  OPCIÓN 1 - Habilitar rutas largas en Windows (Recomendado):\n"
                    "  1. Abre PowerShell como Administrador\n"
                    "  2. Ejecuta este comando:\n"
                    "     New-ItemProperty -Path \"HKLM:\\SYSTEM\\CurrentControlSet\\Control\\FileSystem\" -Name \"LongPathsEnabled\" -Value 1 -PropertyType DWORD -Force\n"
                    "  3. Reinicia tu computadora\n"
                    "  4. Intenta instalar TensorFlow nuevamente:\n"
                    "     pip install tensorflow\n\n"
                    "  OPCIÓN 2 - Usar entorno virtual en ubicación corta:\n"
                    "  1. Crea un entorno virtual en una ruta corta (ej: C:\\venv):\n"
                    "     python -m venv C:\\venv\n"
                    "  2. Actívalo:\n"
                    "     C:\\venv\\Scripts\\activate\n"
                    "  3. Instala TensorFlow:\n"
                    "     pip install tensorflow\n\n"
                    "  OPCIÓN 3 - Instalar TensorFlow con pip usando --no-cache-dir:\n"
                    "  pip install --no-cache-dir tensorflow\n\n"
                )
            
            errors.append(
                "TensorFlow está instalado de forma corrupta o incompleta.\n"
                "  Esto generalmente ocurre cuando:\n"
                "  - La instalación de TensorFlow se interrumpió\n"
                "  - Hay conflictos entre versiones de Python\n"
                "  - Hay archivos corruptos en la instalación\n"
                + long_path_error_msg +
                "  SOLUCIÓN GENERAL:\n"
                "  1. Desinstalar TensorFlow:\n"
                "     pip uninstall tensorflow\n"
                "  2. Limpiar la caché de pip:\n"
                "     pip cache purge\n"
                "  3. Reinstalar TensorFlow:\n"
                "     pip install tensorflow\n\n"
                "  Si el problema persiste, intenta:\n"
                "  - Usar un entorno virtual limpio\n"
                "  - Verificar que Python sea compatible (3.8-3.11)\n"
                "  - Reinstalar Python si es necesario"
            )
        else:
            missing_deps.append("tensorflow")
            errors.append(f"Error al importar TensorFlow: {e}")
    except Exception as e:
        errors.append(f"Error inesperado al verificar TensorFlow: {e}")
    
    # Mostrar errores si los hay
    if missing_deps or errors:
        print("="*60)
        print("❌ ERROR: DEPENDENCIAS FALTANTES O CORRUPTAS")
        print("="*60)
        
        if missing_deps:
            print("\n📦 Paquetes faltantes:")
            for dep in missing_deps:
                print(f"  - {dep}")
            print("\n💡 Para instalar las dependencias faltantes, ejecuta:")
            print(f"   pip install {' '.join(missing_deps)}")
            
            # Si TensorFlow está en las dependencias faltantes y es Windows, sugerir script auxiliar
            if "tensorflow" in missing_deps and sys.platform.startswith('win'):
                script_path = os.path.join(os.path.dirname(__file__), "install_tensorflow_windows.py")
                if os.path.exists(script_path):
                    print(f"\n💡 También puedes usar el script auxiliar de instalación:")
                    print(f"   python {script_path}")
        
        if errors:
            print("\n⚠️  Errores detectados:")
            for error in errors:
                print(f"\n{error}")
        
        print("\n" + "="*60)
        sys.exit(1)
    
    return True

# Verificar dependencias antes de continuar
check_dependencies()

# Ahora importar las dependencias (ya verificadas)
import cv2
import numpy as np
import tensorflow as tf
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Conv2D, MaxPooling2D, Flatten, Dense, Dropout
from tensorflow.keras.utils import to_categorical
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
import pandas as pd

# Configuración
MODEL_DIR = "model"
MODEL_PATH = os.path.join(MODEL_DIR, "gesture_model_camera.h5")
CLASS_NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'K', 'L', 'M', 
               'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y']

def find_data_directory():
    """Buscar el directorio de datos en ubicaciones comunes"""
    # Obtener el directorio del script
    script_dir = os.path.dirname(os.path.abspath(__file__))
    
    # Ubicaciones posibles donde buscar collected_data
    possible_locations = [
        "collected_data",  # Relativo al directorio actual
        os.path.join(script_dir, "collected_data"),  # En el mismo directorio que el script
        os.path.join(script_dir, "..", "colecciones", "collected_data"),  # En colecciones/
        os.path.join(script_dir, "..", "..", "colecciones", "collected_data"),  # Nivel superior
        os.path.join(script_dir, "..", "collected_data"),  # Un nivel arriba
    ]
    
    # Buscar el directorio que existe y contiene al menos una clase
    for location in possible_locations:
        abs_path = os.path.abspath(location)
        if os.path.exists(abs_path):
            # Verificar que contiene al menos una carpeta de clase
            for class_name in CLASS_NAMES:
                class_dir = os.path.join(abs_path, class_name)
                if os.path.exists(class_dir):
                    # Verificar que tiene imágenes
                    image_files = [f for f in os.listdir(class_dir) if f.endswith('.png')]
                    if len(image_files) > 0:
                        return abs_path
    
    return None

def load_images_from_directory(data_dir):
    """Cargar imágenes desde los directorios de clases"""
    images = []
    labels = []
    
    print("Cargando imágenes...")
    for class_idx, class_name in enumerate(CLASS_NAMES):
        class_dir = os.path.join(data_dir, class_name)
        
        if not os.path.exists(class_dir):
            print(f"  ⚠ Directorio no encontrado: {class_dir}")
            continue
        
        image_files = [f for f in os.listdir(class_dir) if f.endswith('.png')]
        
        if len(image_files) == 0:
            print(f"  ⚠ No hay imágenes para la clase '{class_name}'")
            continue
        
        print(f"  Cargando {len(image_files)} imágenes de la clase '{class_name}'...")
        
        for img_file in image_files:
            img_path = os.path.join(class_dir, img_file)
            
            # Leer imagen (ya está en escala de grises y 28x28)
            img = cv2.imread(img_path, cv2.IMREAD_GRAYSCALE)
            
            if img is None:
                continue
            
            # Verificar dimensiones
            if img.shape != (28, 28):
                img = cv2.resize(img, (28, 28), interpolation=cv2.INTER_AREA)
            
            # Normalizar a [0, 1]
            img = img.astype('float32') / 255.0
            
            images.append(img)
            labels.append(class_idx)
    
    if len(images) == 0:
        raise ValueError("No se encontraron imágenes para entrenar. Ejecuta 'collect_training_data.py' primero.")
    
    print(f"\n✓ Total de imágenes cargadas: {len(images)}")
    print(f"✓ Número de clases: {len(set(labels))}")
    
    # Convertir a arrays de numpy
    images = np.array(images)
    labels = np.array(labels)
    
    # Reshape para el modelo (agregar dimensión de canal)
    images = images.reshape(-1, 28, 28, 1)
    
    # One-hot encoding de las etiquetas
    num_classes = len(CLASS_NAMES)
    labels_categorical = to_categorical(labels, num_classes)
    
    return images, labels_categorical, labels

def build_model(num_classes):
    """Construir el modelo (misma arquitectura que el modelo original)"""
    model = Sequential([
        Conv2D(32, kernel_size=(3,3), activation='relu', input_shape=(28,28,1)),
        MaxPooling2D((2,2)),
        Conv2D(64, (3,3), activation='relu'),
        MaxPooling2D((2,2)),
        Flatten(),
        Dense(128, activation='relu'),
        Dropout(0.5),
        Dense(num_classes, activation='softmax')
    ])
    
    model.compile(optimizer='adam', 
                  loss='categorical_crossentropy', 
                  metrics=['accuracy'])
    
    return model

def train_model_from_scratch(images, labels):
    """Entrenar modelo desde cero"""
    print("\n" + "="*60)
    print("ENTRENANDO MODELO DESDE CERO")
    print("="*60)
    
    # Dividir datos en entrenamiento y validación
    X_train, X_val, y_train, y_val = train_test_split(
        images, labels, test_size=0.2, random_state=42, stratify=labels
    )
    
    print(f"\nDatos de entrenamiento: {len(X_train)} imágenes")
    print(f"Datos de validación: {len(X_val)} imágenes")
    
    # Construir modelo
    num_classes = len(CLASS_NAMES)
    model = build_model(num_classes)
    
    print("\nArquitectura del modelo:")
    model.summary()
    
    # Configurar callbacks
    from tensorflow.keras.callbacks import ModelCheckpoint, EarlyStopping, ReduceLROnPlateau
    
    os.makedirs(MODEL_DIR, exist_ok=True)
    
    callbacks = [
        ModelCheckpoint(
            MODEL_PATH,
            monitor='val_accuracy',
            save_best_only=True,
            verbose=1,
            mode='max'
        ),
        EarlyStopping(
            monitor='val_accuracy',
            patience=10,
            restore_best_weights=True,
            verbose=1
        ),
        ReduceLROnPlateau(
            monitor='val_loss',
            factor=0.5,
            patience=5,
            min_lr=0.0001,
            verbose=1
        )
    ]
    
    # Entrenar modelo
    print("\nIniciando entrenamiento...")
    history = model.fit(
        X_train, y_train,
        validation_data=(X_val, y_val),
        epochs=50,
        batch_size=32,
        callbacks=callbacks,
        verbose=1
    )
    
    return model, history

def fine_tune_model(images, labels, base_model_path=None):
    """Fine-tuning: cargar modelo existente y reentrenarlo con nuevas imágenes"""
    print("\n" + "="*60)
    print("FINE-TUNING: REENTRENANDO MODELO EXISTENTE")
    print("="*60)
    
    num_classes = len(CLASS_NAMES)
    
    # Intentar cargar modelo base
    if base_model_path and os.path.exists(base_model_path):
        print(f"\nCargando modelo base desde: {base_model_path}")
        
        # Intentar cargar modelo completo primero
        base_model = None
        try:
            base_model = tf.keras.models.load_model(base_model_path)
            print("✓ Modelo base cargado completamente")
        except Exception as e:
            if "batch_shape" in str(e) or "Unrecognized keyword" in str(e):
                print("  ⚠ Problema de compatibilidad detectado, cargando solo pesos...")
            else:
                print(f"  ⚠ Error al cargar modelo: {e}")
                print("  Intentando cargar solo pesos...")
        
        # Si no se pudo cargar el modelo completo, construir nuevo y cargar pesos
        if base_model is None:
            print("  Construyendo nuevo modelo con misma arquitectura...")
            model = build_model(num_classes)
            try:
                # Intentar cargar pesos del modelo base
                model.load_weights(base_model_path, by_name=True, skip_mismatch=True)
                print("  ✓ Pesos cargados (algunos pueden no coincidir si la arquitectura difiere)")
            except Exception as e2:
                print(f"  ⚠ No se pudieron cargar los pesos: {e2}")
                print("  Usando pesos aleatorios iniciales...")
        else:
            # Modelo cargado correctamente
            # Verificar número de clases
            try:
                base_num_classes = base_model.layers[-1].output_shape[-1]
                print(f"  Clases en modelo base: {base_num_classes}")
                print(f"  Clases necesarias: {num_classes}")
                
                if base_num_classes == num_classes:
                    # El modelo tiene el número correcto de clases
                    model = base_model
                    print("  ✓ El modelo base tiene el número correcto de clases")
                    # Configurar learning rate más bajo para fine-tuning
                    model.compile(
                        optimizer=tf.keras.optimizers.Adam(learning_rate=0.0001),
                        loss='categorical_crossentropy',
                        metrics=['accuracy']
                    )
                else:
                    # El modelo tiene diferente número de clases
                    print("  ⚠ El modelo base tiene diferente número de clases")
                    print("  Construyendo nuevo modelo y cargando pesos de capas convolucionales...")
                    # Construir nuevo modelo
                    model = build_model(num_classes)
                    # Intentar transferir pesos de las capas convolucionales
                    try:
                        # Las primeras capas (convolucionales) deberían ser compatibles
                        for i, layer in enumerate(model.layers):
                            if i < len(base_model.layers) - 2:  # Excluir últimas capas
                                try:
                                    layer.set_weights(base_model.layers[i].get_weights())
                                    print(f"    ✓ Pesos transferidos para capa {i}: {layer.name}")
                                except Exception:
                                    print(f"    ⚠ No se pudieron transferir pesos para capa {i}: {layer.name}")
                    except Exception as e3:
                        print(f"  ⚠ Error al transferir pesos: {e3}")
                        print("  Usando pesos aleatorios iniciales...")
            except Exception as e:
                print(f"  ⚠ Error al verificar modelo: {e}")
                print("  Construyendo nuevo modelo...")
                model = build_model(num_classes)
    else:
        print("\n⚠ No se encontró modelo base. Construyendo nuevo modelo desde cero...")
        model = build_model(num_classes)
    
    # Dividir datos
    X_train, X_val, y_train, y_val = train_test_split(
        images, labels, test_size=0.2, random_state=42, stratify=labels
    )
    
    print(f"\nDatos de entrenamiento: {len(X_train)} imágenes")
    print(f"Datos de validación: {len(X_val)} imágenes")
    
    # Configurar callbacks
    from tensorflow.keras.callbacks import ModelCheckpoint, EarlyStopping, ReduceLROnPlateau
    
    os.makedirs(MODEL_DIR, exist_ok=True)
    
    callbacks = [
        ModelCheckpoint(
            MODEL_PATH,
            monitor='val_accuracy',
            save_best_only=True,
            verbose=1,
            mode='max'
        ),
        EarlyStopping(
            monitor='val_accuracy',
            patience=10,
            restore_best_weights=True,
            verbose=1
        ),
        ReduceLROnPlateau(
            monitor='val_loss',
            factor=0.5,
            patience=5,
            min_lr=0.0001,
            verbose=1
        )
    ]
    
    # Entrenar (el learning rate ya se configuró arriba si se cargó el modelo base)
    # Si no se configuró, usar learning rate estándar
    try:
        # Verificar si ya se compiló con learning rate bajo
        current_lr = model.optimizer.learning_rate.numpy() if hasattr(model.optimizer.learning_rate, 'numpy') else None
        if current_lr is None or current_lr >= 0.001:
            # No se configuró learning rate bajo, configurarlo ahora
            print("\nConfigurando learning rate reducido para fine-tuning...")
            model.compile(
                optimizer=tf.keras.optimizers.Adam(learning_rate=0.0001),
                loss='categorical_crossentropy',
                metrics=['accuracy']
            )
    except:
        # Si hay algún error, compilar con learning rate estándar
        model.compile(
            optimizer=tf.keras.optimizers.Adam(learning_rate=0.0001),
            loss='categorical_crossentropy',
            metrics=['accuracy']
        )
    
    # Entrenar
    print("\nIniciando entrenamiento...")
    history = model.fit(
        X_train, y_train,
        validation_data=(X_val, y_val),
        epochs=30,
        batch_size=32,
        callbacks=callbacks,
        verbose=1
    )
    
    return model, history

def main():
    """Función principal"""
    print("="*60)
    print("REENTRENAMIENTO DEL MODELO CON IMÁGENES DE CÁMARA")
    print("="*60)
    
    # Buscar el directorio de datos
    DATA_DIR = find_data_directory()
    
    if DATA_DIR is None:
        print("\n❌ ERROR: No se encuentra el directorio de datos 'collected_data'")
        print("\nUbicaciones donde se buscó:")
        script_dir = os.path.dirname(os.path.abspath(__file__))
        print(f"  - {os.path.abspath('collected_data')}")
        print(f"  - {os.path.join(script_dir, 'collected_data')}")
        print(f"  - {os.path.abspath(os.path.join(script_dir, '..', 'colecciones', 'collected_data'))}")
        print(f"  - {os.path.abspath(os.path.join(script_dir, '..', 'collected_data'))}")
        print("\n💡 Soluciones:")
        print("  1. Ejecuta primero 'collect_training_data.py' para capturar imágenes")
        print("  2. O especifica manualmente la ruta del directorio 'collected_data'")
        print("\nSi las imágenes están en otra ubicación, puedes modificar el script")
        print("o crear un enlace simbólico desde esa ubicación.")
        return
    
    print(f"\n✓ Directorio de datos encontrado: {DATA_DIR}")
    
    # Cargar imágenes
    try:
        images, labels_categorical, labels = load_images_from_directory(DATA_DIR)
    except ValueError as e:
        print(f"\n❌ ERROR: {e}")
        return
    
    # Verificar que hay suficientes datos
    min_images_per_class = 10
    class_counts = {}
    for label in labels:
        class_counts[label] = class_counts.get(label, 0) + 1
    
    insufficient_classes = [CLASS_NAMES[i] for i in class_counts.keys() 
                           if class_counts[i] < min_images_per_class]
    
    if insufficient_classes:
        print(f"\n⚠ ADVERTENCIA: Algunas clases tienen menos de {min_images_per_class} imágenes:")
        for class_name in insufficient_classes:
            class_idx = CLASS_NAMES.index(class_name)
            count = class_counts.get(class_idx, 0)
            print(f"  {class_name}: {count} imágenes")
        print("\nSe recomienda tener al menos 10-20 imágenes por clase para un buen entrenamiento.")
        print("¿Deseas continuar de todas formas? (s/n): ", end='')
        response = input().strip().lower()
        if response != 's':
            return
    
    # Preguntar tipo de entrenamiento
    print("\n" + "="*60)
    print("TIPO DE ENTRENAMIENTO")
    print("="*60)
    print("1. Entrenar desde cero (recomendado si tienes muchas imágenes)")
    print("2. Fine-tuning (reentrenar modelo existente)")
    print("\nSelecciona una opción (1 o 2): ", end='')
    
    choice = input().strip()
    
    base_model_path = os.path.join(MODEL_DIR, "gesture_model.h5")
    
    if choice == "1":
        model, history = train_model_from_scratch(images, labels_categorical)
    elif choice == "2":
        model, history = fine_tune_model(images, labels_categorical, base_model_path)
    else:
        print("Opción inválida. Usando entrenamiento desde cero.")
        model, history = train_model_from_scratch(images, labels_categorical)
    
    # Guardar modelo final
    print(f"\n✓ Modelo guardado en: {os.path.abspath(MODEL_PATH)}")
    
    # Evaluar modelo
    print("\n" + "="*60)
    print("EVALUACIÓN DEL MODELO")
    print("="*60)
    
    X_train, X_val, y_train, y_val = train_test_split(
        images, labels_categorical, test_size=0.2, random_state=42, stratify=labels
    )
    
    train_loss, train_acc = model.evaluate(X_train, y_train, verbose=0)
    val_loss, val_acc = model.evaluate(X_val, y_val, verbose=0)
    
    print(f"\nPrecisión en entrenamiento: {train_acc:.4f} ({train_acc*100:.2f}%)")
    print(f"Precisión en validación: {val_acc:.4f} ({val_acc*100:.2f}%)")
    
    print("\n" + "="*60)
    print("✓ ENTRENAMIENTO COMPLETADO")
    print("="*60)
    print(f"\nModelo guardado en: {MODEL_PATH}")
    print("\nPara usar el nuevo modelo, actualiza 'app.py' para cargar:")
    print(f"  MODEL_PATH = '{MODEL_PATH}'")
    print("\nO renombra el archivo:")
    print(f"  mv {MODEL_PATH} {os.path.join(MODEL_DIR, 'gesture_model.h5')}")

if __name__ == '__main__':
    main()

