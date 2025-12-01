<?php
// Script de prueba para verificar la conexión a la base de datos
header('Content-Type: application/json; charset=utf-8');

// Configuración de CORS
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
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, Accept, Origin');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit(0);
}

// Configuración de la base de datos
define('DB_HOST', 'localhost');
define('DB_NAME', 'handtalk_db');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_CHARSET', 'utf8mb4');

$result = [
    'success' => false,
    'message' => '',
    'details' => []
];

try {
    // Paso 1: Verificar extensión PDO
    if (!extension_loaded('pdo') || !extension_loaded('pdo_mysql')) {
        throw new Exception('La extensión PDO o PDO_MySQL no está cargada. Verifica la configuración de PHP.');
    }
    $result['details']['pdo_loaded'] = true;
    
    // Paso 2: Intentar conectar sin especificar base de datos
    $dsn_no_db = "mysql:host=" . DB_HOST . ";charset=" . DB_CHARSET;
    $pdo_no_db = new PDO($dsn_no_db, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION
    ]);
    $result['details']['mysql_connection'] = 'OK';
    $result['details']['mysql_version'] = $pdo_no_db->query('SELECT VERSION()')->fetchColumn();
    
    // Paso 3: Verificar si la base de datos existe
    $stmt = $pdo_no_db->query("SHOW DATABASES LIKE '" . DB_NAME . "'");
    $db_exists = $stmt->rowCount() > 0;
    $result['details']['database_exists'] = $db_exists;
    
    if (!$db_exists) {
        throw new Exception('La base de datos "' . DB_NAME . '" no existe. Ejecuta el script database.sql para crearla.');
    }
    
    // Paso 4: Conectar a la base de datos específica
    $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
    ]);
    $result['details']['database_connection'] = 'OK';
    
    // Paso 5: Verificar tablas
    $stmt = $pdo->query("SHOW TABLES");
    $tables = $stmt->fetchAll(PDO::FETCH_COLUMN);
    $result['details']['tables'] = $tables;
    $result['details']['table_count'] = count($tables);
    
    // Paso 6: Probar una consulta simple
    $stmt = $pdo->query("SELECT COUNT(*) as count FROM users");
    $user_count = $stmt->fetch()['count'];
    $result['details']['users_count'] = $user_count;
    
    $result['success'] = true;
    $result['message'] = 'Conexión a la base de datos exitosa';
    
} catch (PDOException $e) {
    $result['success'] = false;
    $result['message'] = 'Error de conexión PDO: ' . $e->getMessage();
    $result['details']['error_code'] = $e->getCode();
    $result['details']['error_info'] = $e->errorInfo;
    
} catch (Exception $e) {
    $result['success'] = false;
    $result['message'] = $e->getMessage();
}

echo json_encode($result, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
?>

