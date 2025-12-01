<?php
require_once '../config.php';

$db = Database::getInstance()->getConnection();
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $username = $_GET['username'] ?? '';
        
        $stmt = $db->prepare("SELECT * FROM accessibility_settings WHERE username = ?");
        $stmt->execute([$username]);
        $settings = $stmt->fetch();
        
        if ($settings) {
            sendJsonResponse([
                'success' => true,
                'settings' => [
                    'fontSize' => $settings['font_size'],
                    'theme' => $settings['theme'],
                    'highContrast' => (bool)$settings['high_contrast']
                ]
            ]);
        } else {
            // Retornar valores por defecto
            sendJsonResponse([
                'success' => true,
                'settings' => [
                    'fontSize' => 'medium',
                    'theme' => 'light',
                    'highContrast' => false
                ]
            ]);
        }
        break;

    case 'POST':
        $data = getJsonInput();
        $username = $data['username'];
        
        $stmt = $db->prepare("INSERT INTO accessibility_settings 
            (username, font_size, theme, high_contrast) 
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE 
            font_size = ?, theme = ?, high_contrast = ?");
        
        $stmt->execute([
            $username,
            $data['fontSize'],
            $data['theme'],
            $data['highContrast'] ? 1 : 0,
            $data['fontSize'],
            $data['theme'],
            $data['highContrast'] ? 1 : 0
        ]);
        
        sendJsonResponse(['success' => true, 'message' => 'Configuración guardada']);
        break;

    default:
        sendJsonResponse(['error' => 'Método no permitido'], 405);
        break;
}
?>

