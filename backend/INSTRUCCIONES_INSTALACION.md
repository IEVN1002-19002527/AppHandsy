# Instrucciones para Ejecutar database.sql en Laragon

## Opción 1: Usando HeidiSQL (Recomendado)

### Paso 1: Abrir HeidiSQL
1. Abre **Laragon**
2. Haz clic en el botón **"Database"** en la barra de herramientas
3. O busca **HeidiSQL** en el menú de Laragon
4. Se abrirá HeidiSQL automáticamente

### Paso 2: Conectar a MySQL
1. En la ventana de conexión de HeidiSQL:
   - **Host**: `localhost` o `127.0.0.1`
   - **Usuario**: `root`
   - **Contraseña**: (dejar vacío - por defecto en Laragon)
   - **Puerto**: `3306`
2. Haz clic en **"Abrir"** o **"Open"**

### Paso 3: Ejecutar el Script SQL
1. Una vez conectado, haz clic en la pestaña **"Consulta"** o **"Query"**
2. Abre el archivo `database.sql` con un editor de texto (Notepad++, VS Code, etc.)
3. **Copia todo el contenido** del archivo (Ctrl + A, luego Ctrl + C)
4. **Pega el contenido** en la pestaña de consulta de HeidiSQL (Ctrl + V)
5. Haz clic en el botón **"Ejecutar"** (ícono de play) o presiona **F9**
6. Verás mensajes de éxito indicando que las tablas se crearon correctamente

---

## Opción 2: Usando phpMyAdmin

### Paso 1: Abrir phpMyAdmin
1. Abre **Laragon**
2. Asegúrate de que Apache y MySQL estén ejecutándose (botones verdes)
3. Haz clic en **"www"** en Laragon o abre tu navegador
4. Ve a `http://localhost/phpmyadmin`
5. Inicia sesión con:
   - **Usuario**: `root`
   - **Contraseña**: (dejar vacío)

### Paso 2: Ejecutar el Script
1. En phpMyAdmin, haz clic en la pestaña **"SQL"** en la parte superior
2. Abre el archivo `database.sql` con un editor de texto
3. **Copia todo el contenido** del archivo
4. **Pega el contenido** en el área de texto de SQL en phpMyAdmin
5. Haz clic en el botón **"Continuar"** o **"Go"**
6. Verás mensajes de éxito

---

## Opción 3: Usando la Línea de Comandos (MySQL CLI)

### Paso 1: Abrir Terminal/CMD
1. Abre **PowerShell** o **CMD** como administrador
2. Navega a la carpeta donde está `database.sql`:
   ```powershell
   cd C:\handsy2\backend
   ```

### Paso 2: Ejecutar el Script
```powershell
# Si MySQL está en el PATH de Laragon:
mysql -u root -p < database.sql

# O si necesitas especificar la ruta completa:
"C:\laragon\bin\mysql\mysql-8.0.30\bin\mysql.exe" -u root < database.sql
```

**Nota**: Si te pide contraseña, simplemente presiona Enter (Laragon por defecto no tiene contraseña para root).

---

## Verificar que se Creó Correctamente

Después de ejecutar el script, verifica que la base de datos y las tablas se crearon:

### En HeidiSQL:
1. En el panel izquierdo, expande la base de datos `handtalk_db`
2. Deberías ver las siguientes tablas:
   - `users`
   - `user_profiles`
   - `user_statistics`
   - `module_progress`
   - `activity_history`
   - `user_notifications`
   - `multimedia`
   - `help_requests`
   - `accessibility_settings`

### En phpMyAdmin:
1. En el panel izquierdo, haz clic en `handtalk_db`
2. Deberías ver todas las tablas listadas

### En MySQL CLI:
```sql
USE handtalk_db;
SHOW TABLES;
```

Deberías ver todas las tablas listadas.

---

## Solución de Problemas

### Error: "Access denied for user 'root'@'localhost'"
- Verifica que MySQL esté ejecutándose en Laragon
- Asegúrate de usar el usuario `root` sin contraseña

### Error: "Database already exists"
- Esto es normal si ya ejecutaste el script antes
- El script usa `CREATE DATABASE IF NOT EXISTS`, así que es seguro ejecutarlo múltiples veces

### Error: "Table already exists"
- Similar al anterior, el script usa `CREATE TABLE IF NOT EXISTS`
- Es seguro ejecutar el script múltiples veces

### No puedo encontrar HeidiSQL
- En Laragon, ve a **Menu > Tools > Database**
- O busca "HeidiSQL" en el menú de inicio de Windows

---

## Nota Importante

El script SQL crea automáticamente:
- La base de datos `handtalk_db`
- Todas las tablas necesarias
- Los índices y relaciones (foreign keys)
- **NO crea el usuario admin por defecto** - se creará automáticamente al hacer el primer login con:
  - Usuario: `admin`
  - Contraseña: `admin123`

