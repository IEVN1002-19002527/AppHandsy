<?php
require_once '../config.php';

$db = Database::getInstance()->getConnection();
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'POST':
        $data = getJsonInput();
        
        $stmt = $db->prepare("INSERT INTO help_requests 
            (username, email, full_name, request_type, subject, message) 
            VALUES (?, ?, ?, ?, ?, ?)");
        
        $stmt->execute([
            $data['username'] ?? null,
            $data['email'],
            $data['fullName'] ?? null,
            $data['requestType'],
            $data['subject'],
            $data['message']
        ]);
        
        sendJsonResponse(['success' => true, 'message' => 'Solicitud enviada correctamente']);
        break;

    case 'GET':
        $stmt = $db->query("SELECT * FROM help_requests ORDER BY created_at DESC");
        $requests = $stmt->fetchAll();
        sendJsonResponse(['success' => true, 'requests' => $requests]);
        break;

    default:
        sendJsonResponse(['error' => 'Método no permitido'], 405);
        break;
}
?>

