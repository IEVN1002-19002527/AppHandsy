<?php
// Desactivar salida de errores que puedan interferir con JSON
error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);

// Iniciar buffer de salida para capturar cualquier salida no deseada
ob_start();

// Configuración de CORS - DEBE estar al inicio, antes de cualquier salida
// Configurar CORS siempre, incluso si hay errores
if (!headers_sent()) {
    // Obtener el origen de la petición
    $origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
    
    // Lista de orígenes permitidos
    $allowed_origins = [
        'http://localhost:4200',
        'http://localhost:4201',
        'http://127.0.0.1:4200',
        'http://127.0.0.1:4201',
        'http://localhost',
        'http://127.0.0.1'
    ];
    
    // Si el origen está en la lista permitida, usarlo
    // IMPORTANTE: No se puede usar '*' con Access-Control-Allow-Credentials: true
    if (!empty($origin) && in_array($origin, $allowed_origins)) {
        header("Access-Control-Allow-Origin: $origin");
    } else {
        // Si no hay origen o no está en la lista, usar el primer origen permitido por defecto
        // (no se puede usar '*' con credentials)
        header("Access-Control-Allow-Origin: {$allowed_origins[0]}");
    }
    
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS, PATCH');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, Accept, Origin');
    header('Access-Control-Max-Age: 86400'); // 24 horas
}

// Manejar preflight requests (OPTIONS)
if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    // Limpiar el buffer de salida antes de responder a OPTIONS
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    http_response_code(200);
    exit(0);
}

// Establecer el tipo de contenido solo si no es una petición OPTIONS
if ($_SERVER['REQUEST_METHOD'] !== 'OPTIONS') {
    header('Content-Type: application/json; charset=utf-8');
}

// Configuración de la base de datos MySQL
define('DB_HOST', 'localhost');
define('DB_NAME', 'handtalk_db');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_CHARSET', 'utf8mb4');

// Clase para manejar la conexión a la base de datos
class Database {
    private static $instance = null;
    private $conn;

    private function __construct() {
        try {
            // Primero verificar que las extensiones PDO estén cargadas
            if (!extension_loaded('pdo') || !extension_loaded('pdo_mysql')) {
                throw new PDOException('La extensión PDO o PDO_MySQL no está cargada. Verifica la configuración de PHP.');
            }
            
            $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ];
            $this->conn = new PDO($dsn, DB_USER, DB_PASS, $options);
        } catch (PDOException $e) {
            // Limpiar buffer antes de enviar error
            while (ob_get_level() > 0) {
                ob_end_clean();
            }
            
            // Asegurar que los headers CORS estén presentes incluso en errores
            if (!headers_sent()) {
                $origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
                $allowed_origins = [
                    'http://localhost:4200',
                    'http://localhost:4201',
                    'http://127.0.0.1:4200',
                    'http://127.0.0.1:4201',
                    'http://localhost',
                    'http://127.0.0.1'
                ];
                
                if (!empty($origin) && in_array($origin, $allowed_origins)) {
                    header("Access-Control-Allow-Origin: $origin");
                } else {
                    header("Access-Control-Allow-Origin: http://localhost:4200");
                }
                header('Access-Control-Allow-Credentials: true');
                header('Content-Type: application/json; charset=utf-8');
                http_response_code(500);
            }
            
            $errorMessage = 'Error de conexión a la base de datos';
            $errorDetails = $e->getMessage();
            
            // Mensajes más descriptivos según el código de error
            if ($e->getCode() == 1049) {
                $errorMessage = 'La base de datos "' . DB_NAME . '" no existe';
                $errorDetails = 'Ejecuta el script database.sql para crear la base de datos y las tablas.';
            } elseif ($e->getCode() == 1045) {
                $errorMessage = 'Error de autenticación';
                $errorDetails = 'Usuario o contraseña incorrectos. Verifica las credenciales en config.php';
            } elseif ($e->getCode() == 2002) {
                $errorMessage = 'No se puede conectar al servidor MySQL';
                $errorDetails = 'Verifica que MySQL esté ejecutándose en Laragon';
            }
            
            echo json_encode([
                'success' => false,
                'error' => $errorMessage,
                'details' => $errorDetails,
                'error_code' => $e->getCode()
            ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            exit();
        }
    }

    public static function getInstance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    public function getConnection() {
        return $this->conn;
    }
}

// Función helper para obtener JSON del request
function getJsonInput() {
    $json = file_get_contents('php://input');
    return json_decode($json, true);
}

// Función helper para enviar respuesta JSON
function sendJsonResponse($data, $statusCode = 200) {
    // Limpiar todos los niveles del buffer de salida
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    
    // Asegurar que no haya salida antes
    if (!headers_sent()) {
        http_response_code($statusCode);
        header('Content-Type: application/json; charset=utf-8');
    }
    
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    
    if ($json === false) {
        // Si hay error al codificar JSON, enviar error
        if (!headers_sent()) {
            http_response_code(500);
        }
        $errorData = ['success' => false, 'error' => 'Error al codificar respuesta JSON: ' . json_last_error_msg()];
        echo json_encode($errorData);
    } else {
        echo $json;
    }
    
    exit();
}

// Función helper para validar autenticación (opcional, según necesidad)
function requireAuth() {
    // Implementar validación de token JWT o sesión según sea necesario
    return true;
}
