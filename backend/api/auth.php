<?php
// Incluir config.php al inicio para asegurar que los headers CORS se envíen primero
// config.php ya maneja las peticiones OPTIONS y establece los headers CORS
require_once '../config.php';

$db = Database::getInstance()->getConnection();
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'POST':
        $data = getJsonInput();
        $action = $data['action'] ?? '';

        if ($action === 'login') {
            $username = $data['username'] ?? '';
            $password = $data['password'] ?? '';

            $stmt = $db->prepare("SELECT id, username, email, password, role FROM users WHERE username = ?");
            $stmt->execute([$username]);
            $user = $stmt->fetch();

            // Si no existe el usuario admin, crearlo
            if (!$user && $username === 'admin' && $password === 'admin123') {
                $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
                $stmt = $db->prepare("INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, 'admin')");
                $stmt->execute([$username, 'admin@handtalk.com', $hashedPassword]);
                
                // Crear perfil y estadísticas iniciales
                $profileStmt = $db->prepare("INSERT INTO user_profiles (username, email) VALUES (?, ?)");
                $profileStmt->execute([$username, 'admin@handtalk.com']);
                $statsStmt = $db->prepare("INSERT INTO user_statistics (username) VALUES (?)");
                $statsStmt->execute([$username]);
                $notifStmt = $db->prepare("INSERT INTO user_notifications (username) VALUES (?)");
                $notifStmt->execute([$username]);
                $accStmt = $db->prepare("INSERT INTO accessibility_settings (username) VALUES (?)");
                $accStmt->execute([$username]);
                
                // Obtener el usuario recién creado
                $stmt = $db->prepare("SELECT id, username, email, password, role FROM users WHERE username = ?");
                $stmt->execute([$username]);
                $user = $stmt->fetch();
            }

            if ($user && password_verify($password, $user['password'])) {
                unset($user['password']);
                sendJsonResponse(['success' => true, 'user' => $user]);
            } else {
                sendJsonResponse(['success' => false, 'message' => 'Credenciales inválidas'], 401);
            }
        } 
        elseif ($action === 'register') {
            $username = $data['username'] ?? '';
            $email = $data['email'] ?? '';
            $password = $data['password'] ?? '';
            $role = $data['role'] ?? 'user'; // Permitir especificar rol

            // Verificar si el usuario ya existe
            $stmt = $db->prepare("SELECT id FROM users WHERE username = ? OR email = ?");
            $stmt->execute([$username, $email]);
            if ($stmt->fetch()) {
                sendJsonResponse(['success' => false, 'message' => 'El usuario o email ya existe'], 400);
                return;
            }

            // Crear nuevo usuario
            $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
            $stmt = $db->prepare("INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)");
            
            if ($stmt->execute([$username, $email, $hashedPassword, $role])) {
                // Crear perfil inicial
                $profileStmt = $db->prepare("INSERT INTO user_profiles (username, email) VALUES (?, ?)");
                $profileStmt->execute([$username, $email]);
                
                // Crear estadísticas iniciales
                $statsStmt = $db->prepare("INSERT INTO user_statistics (username) VALUES (?)");
                $statsStmt->execute([$username]);
                
                // Crear notificaciones por defecto
                $notifStmt = $db->prepare("INSERT INTO user_notifications (username) VALUES (?)");
                $notifStmt->execute([$username]);
                
                // Crear configuración de accesibilidad por defecto
                $accStmt = $db->prepare("INSERT INTO accessibility_settings (username) VALUES (?)");
                $accStmt->execute([$username]);

                sendJsonResponse(['success' => true, 'message' => 'Usuario registrado correctamente']);
            } else {
                sendJsonResponse(['success' => false, 'message' => 'Error al registrar usuario'], 500);
            }
        }
        elseif ($action === 'createUser') {
            // Endpoint específico para crear usuarios desde el dashboard (permite especificar rol)
            $username = $data['username'] ?? '';
            $email = $data['email'] ?? '';
            $password = $data['password'] ?? '';
            $role = $data['role'] ?? 'user';

            // Verificar si el usuario ya existe
            $stmt = $db->prepare("SELECT id FROM users WHERE username = ? OR email = ?");
            $stmt->execute([$username, $email]);
            if ($stmt->fetch()) {
                sendJsonResponse(['success' => false, 'message' => 'El usuario o email ya existe'], 400);
                return;
            }

            // Crear nuevo usuario
            $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
            $stmt = $db->prepare("INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)");
            
            if ($stmt->execute([$username, $email, $hashedPassword, $role])) {
                // Crear perfil inicial
                $profileStmt = $db->prepare("INSERT INTO user_profiles (username, email) VALUES (?, ?)");
                $profileStmt->execute([$username, $email]);
                
                // Crear estadísticas iniciales
                $statsStmt = $db->prepare("INSERT INTO user_statistics (username) VALUES (?)");
                $statsStmt->execute([$username]);
                
                // Crear notificaciones por defecto
                $notifStmt = $db->prepare("INSERT INTO user_notifications (username) VALUES (?)");
                $notifStmt->execute([$username]);
                
                // Crear configuración de accesibilidad por defecto
                $accStmt = $db->prepare("INSERT INTO accessibility_settings (username) VALUES (?)");
                $accStmt->execute([$username]);

                sendJsonResponse(['success' => true, 'message' => 'Usuario creado correctamente']);
            } else {
                sendJsonResponse(['success' => false, 'message' => 'Error al crear usuario'], 500);
            }
        }
        break;

    case 'GET':
        $action = $_GET['action'] ?? '';

        if ($action === 'getUser') {
            $username = $_GET['username'] ?? '';
            $stmt = $db->prepare("SELECT id, username, email, role FROM users WHERE username = ?");
            $stmt->execute([$username]);
            $user = $stmt->fetch();
            
            if ($user) {
                sendJsonResponse(['success' => true, 'user' => $user]);
            } else {
                sendJsonResponse(['success' => false, 'message' => 'Usuario no encontrado'], 404);
            }
        }
        elseif ($action === 'getAllUsers') {
            try {
                $stmt = $db->query("SELECT id, username, email, role, created_at FROM users ORDER BY created_at DESC");
                $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
                
                // Asegurar que los datos estén en el formato correcto
                $formattedUsers = array_map(function($user) {
                    return [
                        'id' => (int)$user['id'],
                        'username' => $user['username'],
                        'email' => $user['email'],
                        'role' => $user['role'] ?? 'user',
                        'created_at' => $user['created_at']
                    ];
                }, $users);
                
                sendJsonResponse(['success' => true, 'users' => $formattedUsers]);
            } catch (PDOException $e) {
                sendJsonResponse(['success' => false, 'message' => 'Error al obtener usuarios: ' . $e->getMessage()], 500);
            }
        }
        break;

    default:
        sendJsonResponse(['error' => 'Método no permitido'], 405);
        break;
}
