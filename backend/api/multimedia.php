<?php
require_once '../config.php';

$db = Database::getInstance()->getConnection();
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $action = $_GET['action'] ?? 'getAll';
        
        if ($action === 'getAll') {
            $stmt = $db->query("SELECT * FROM multimedia ORDER BY created_at DESC");
            $items = $stmt->fetchAll();
            sendJsonResponse(['success' => true, 'items' => $items]);
        }
        elseif ($action === 'getById') {
            $id = $_GET['id'] ?? 0;
            $stmt = $db->prepare("SELECT * FROM multimedia WHERE id = ?");
            $stmt->execute([$id]);
            $item = $stmt->fetch();
            
            if ($item) {
                sendJsonResponse(['success' => true, 'item' => $item]);
            } else {
                sendJsonResponse(['success' => false, 'message' => 'No encontrado'], 404);
            }
        }
        break;

    case 'POST':
        $data = getJsonInput();
        $action = $data['action'] ?? '';

        if ($action === 'create') {
            $stmt = $db->prepare("INSERT INTO multimedia (title, description, type, content_data, page_location, tags) 
                VALUES (?, ?, ?, ?, ?, ?)");
            
            $stmt->execute([
                $data['title'],
                $data['description'] ?? null,
                $data['type'],
                $data['contentData'],
                $data['pageLocation'] ?? null,
                json_encode($data['tags'] ?? [])
            ]);
            
            sendJsonResponse(['success' => true, 'id' => $db->lastInsertId()]);
        }
        elseif ($action === 'update') {
            $stmt = $db->prepare("UPDATE multimedia SET 
                title = ?, description = ?, type = ?, content_data = ?, 
                page_location = ?, tags = ? WHERE id = ?");
            
            $stmt->execute([
                $data['title'],
                $data['description'] ?? null,
                $data['type'],
                $data['contentData'],
                $data['pageLocation'] ?? null,
                json_encode($data['tags'] ?? []),
                $data['id']
            ]);
            
            sendJsonResponse(['success' => true, 'message' => 'Actualizado correctamente']);
        }
        elseif ($action === 'delete') {
            $id = $data['id'] ?? 0;
            $stmt = $db->prepare("DELETE FROM multimedia WHERE id = ?");
            $stmt->execute([$id]);
            sendJsonResponse(['success' => true, 'message' => 'Eliminado correctamente']);
        }
        break;

    default:
        sendJsonResponse(['error' => 'Método no permitido'], 405);
        break;
}
?>

