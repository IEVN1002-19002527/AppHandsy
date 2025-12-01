<?php
require_once '../config.php';

$db = Database::getInstance()->getConnection();
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $username = $_GET['username'] ?? '';
        $action = $_GET['action'] ?? 'getProfile';

        if ($action === 'getProfile') {
            // Obtener perfil completo
            $profileStmt = $db->prepare("SELECT * FROM user_profiles WHERE username = ?");
            $profileStmt->execute([$username]);
            $profile = $profileStmt->fetch();

            if (!$profile) {
                sendJsonResponse(['success' => false, 'message' => 'Perfil no encontrado'], 404);
            }

            // Obtener estadísticas
            $statsStmt = $db->prepare("SELECT * FROM user_statistics WHERE username = ?");
            $statsStmt->execute([$username]);
            $stats = $statsStmt->fetch();

            // Obtener progreso por módulo
            $progressStmt = $db->prepare("SELECT module_name, progress FROM module_progress WHERE username = ?");
            $progressStmt->execute([$username]);
            $moduleProgress = [];
            while ($row = $progressStmt->fetch()) {
                $moduleProgress[$row['module_name']] = $row['progress'];
            }

            // Obtener historial de actividades
            $historyStmt = $db->prepare("SELECT activity_date as date, module_name as module, lessons, time_minutes FROM activity_history WHERE username = ? ORDER BY activity_date DESC LIMIT 50");
            $historyStmt->execute([$username]);
            $activityHistory = $historyStmt->fetchAll();

            // Obtener notificaciones
            $notifStmt = $db->prepare("SELECT * FROM user_notifications WHERE username = ?");
            $notifStmt->execute([$username]);
            $notifications = $notifStmt->fetch();

            // Construir objeto de perfil completo
            $fullProfile = [
                'username' => $profile['username'],
                'email' => $profile['email'],
                'fullName' => $profile['full_name'] ?? $profile['username'],
                'educationalLevel' => $profile['educational_level'] ?? 'basico',
                'learningPreferences' => json_decode($profile['learning_preferences'] ?? '[]', true),
                'profilePhoto' => $profile['profile_photo'],
                'notifications' => [
                    'email' => (bool)($notifications['email_notifications'] ?? true),
                    'push' => (bool)($notifications['push_notifications'] ?? true),
                    'lessons' => (bool)($notifications['lessons_notifications'] ?? true),
                    'achievements' => (bool)($notifications['achievements_notifications'] ?? true)
                ],
                'language' => $profile['language'] ?? 'es',
                'statistics' => [
                    'lessonsCompleted' => (int)($stats['lessons_completed'] ?? 0),
                    'totalTimeMinutes' => (int)($stats['total_time_minutes'] ?? 0),
                    'achievements' => json_decode($stats['achievements'] ?? '[]', true),
                    'lastActivity' => $stats['last_activity'] ?? date('Y-m-d\TH:i:s\Z'),
                    'moduleProgress' => [
                        'letras' => (int)($moduleProgress['letras'] ?? 0),
                        'numeros' => (int)($moduleProgress['numeros'] ?? 0),
                        'dias' => (int)($moduleProgress['dias'] ?? 0),
                        'meses' => (int)($moduleProgress['meses'] ?? 0),
                        'palabras' => (int)($moduleProgress['palabras'] ?? 0),
                        'traductor' => (int)($moduleProgress['traductor'] ?? 0)
                    ],
                    'activityHistory' => array_map(function($item) {
                        return [
                            'date' => $item['date'],
                            'module' => $item['module'],
                            'lessons' => (int)$item['lessons'],
                            'timeMinutes' => (int)$item['time_minutes']
                        ];
                    }, $activityHistory)
                ]
            ];

            sendJsonResponse(['success' => true, 'profile' => $fullProfile]);
        }
        elseif ($action === 'getAllProfiles') {
            $stmt = $db->query("SELECT username FROM user_profiles");
            $profiles = [];
            while ($row = $stmt->fetch()) {
                // Llamar recursivamente para obtener cada perfil completo
                $profileStmt = $db->prepare("SELECT * FROM user_profiles WHERE username = ?");
                $profileStmt->execute([$row['username']]);
                $profile = $profileStmt->fetch();
                if ($profile) {
                    $profiles[] = $profile;
                }
            }
            sendJsonResponse(['success' => true, 'profiles' => $profiles]);
        }
        break;

    case 'POST':
        $data = getJsonInput();
        $action = $data['action'] ?? '';

        if ($action === 'saveProfile') {
            $profile = $data['profile'];
            $username = $profile['username'];

            // Actualizar perfil
            $stmt = $db->prepare("UPDATE user_profiles SET 
                email = ?, full_name = ?, educational_level = ?, 
                learning_preferences = ?, profile_photo = ?, language = ?
                WHERE username = ?");
            
            $stmt->execute([
                $profile['email'],
                $profile['fullName'],
                $profile['educationalLevel'],
                json_encode($profile['learningPreferences'] ?? []),
                $profile['profilePhoto'],
                $profile['language'],
                $username
            ]);

            // Actualizar estadísticas
            $stats = $profile['statistics'];
            $statsStmt = $db->prepare("UPDATE user_statistics SET 
                lessons_completed = ?, total_time_minutes = ?, 
                achievements = ?, last_activity = ?
                WHERE username = ?");
            
            $statsStmt->execute([
                $stats['lessonsCompleted'],
                $stats['totalTimeMinutes'],
                json_encode($stats['achievements'] ?? []),
                $stats['lastActivity'],
                $username
            ]);

            // Actualizar progreso por módulo
            foreach ($stats['moduleProgress'] as $module => $progress) {
                $progressStmt = $db->prepare("INSERT INTO module_progress (username, module_name, progress) 
                    VALUES (?, ?, ?) 
                    ON DUPLICATE KEY UPDATE progress = ?");
                $progressStmt->execute([$username, $module, $progress, $progress]);
            }

            // Actualizar notificaciones
            $notif = $profile['notifications'];
            $notifStmt = $db->prepare("UPDATE user_notifications SET 
                email_notifications = ?, push_notifications = ?, 
                lessons_notifications = ?, achievements_notifications = ?
                WHERE username = ?");
            
            $notifStmt->execute([
                $notif['email'] ? 1 : 0,
                $notif['push'] ? 1 : 0,
                $notif['lessons'] ? 1 : 0,
                $notif['achievements'] ? 1 : 0,
                $username
            ]);

            sendJsonResponse(['success' => true, 'message' => 'Perfil actualizado correctamente']);
        }
        elseif ($action === 'updateModuleProgress') {
            $username = $data['username'];
            $moduleName = $data['moduleName'];
            $timeMinutes = $data['timeMinutes'] ?? 2;

            // Obtener progreso actual
            $stmt = $db->prepare("SELECT progress FROM module_progress WHERE username = ? AND module_name = ?");
            $stmt->execute([$username, $moduleName]);
            $current = $stmt->fetch();
            $currentProgress = $current ? (int)$current['progress'] : 0;

            // Límites por módulo
            $limits = [
                'letras' => 14, 'numeros' => 6, 'dias' => 4,
                'meses' => 4, 'palabras' => 4, 'traductor' => 999
            ];
            $limit = $limits[$moduleName] ?? 5;

            if ($currentProgress < $limit) {
                $newProgress = $currentProgress + 1;

                // Actualizar progreso del módulo
                $updateStmt = $db->prepare("INSERT INTO module_progress (username, module_name, progress) 
                    VALUES (?, ?, ?) 
                    ON DUPLICATE KEY UPDATE progress = ?");
                $updateStmt->execute([$username, $moduleName, $newProgress, $newProgress]);

                // Actualizar estadísticas
                $statsStmt = $db->prepare("UPDATE user_statistics SET 
                    lessons_completed = lessons_completed + 1,
                    total_time_minutes = total_time_minutes + ?,
                    last_activity = NOW()
                    WHERE username = ?");
                $statsStmt->execute([$timeMinutes, $username]);

                // Agregar al historial de actividades
                $today = date('Y-m-d');
                $historyStmt = $db->prepare("INSERT INTO activity_history 
                    (username, activity_date, module_name, lessons, time_minutes) 
                    VALUES (?, ?, ?, 1, ?)
                    ON DUPLICATE KEY UPDATE 
                    lessons = lessons + 1, 
                    time_minutes = time_minutes + ?");
                $historyStmt->execute([$username, $today, $moduleName, $timeMinutes, $timeMinutes]);

                // Verificar logros
                if ($newProgress >= $limit) {
                    $achievementMap = [
                        'letras' => 'master_letters',
                        'numeros' => 'master_numbers',
                        'dias' => 'master_days',
                        'meses' => 'master_months',
                        'palabras' => 'master_words',
                        'traductor' => 'master_translator'
                    ];
                    $achievementId = $achievementMap[$moduleName] ?? null;
                    
                    if ($achievementId) {
                        $achStmt = $db->prepare("SELECT achievements FROM user_statistics WHERE username = ?");
                        $achStmt->execute([$username]);
                        $achData = $achStmt->fetch();
                        $achievements = json_decode($achData['achievements'] ?? '[]', true);
                        
                        if (!in_array($achievementId, $achievements)) {
                            $achievements[] = $achievementId;
                            $updateAchStmt = $db->prepare("UPDATE user_statistics SET achievements = ? WHERE username = ?");
                            $updateAchStmt->execute([json_encode($achievements), $username]);
                        }
                    }
                }
            }

            sendJsonResponse(['success' => true, 'message' => 'Progreso actualizado']);
        }
        break;

    default:
        sendJsonResponse(['error' => 'Método no permitido'], 405);
        break;
}
