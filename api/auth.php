<?php
/**
 * ClipsLab Media — Administrator Authentication & Credentials API
 * Validates owner credentials and issues signed HMAC Bearer tokens.
 */

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Admin-Auth, X-Admin-Token');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

define('AUTH_INCLUDED', true);
require_once __DIR__ . '/security.php';

$userConfigFile = __DIR__ . '/admin_config.user.php';
$defaultConfigFile = __DIR__ . '/admin_config.php';

function saveAdminConfig($userFile, $defaultFile, $data) {
    $code = "<?php\nif (!defined('AUTH_INCLUDED')) {\n    http_response_code(403);\n    exit('Access Denied');\n}\n\nreturn " . var_export($data, true) . ";\n";
    $okUser = @file_put_contents($userFile, $code, LOCK_EX);
    $okDefault = @file_put_contents($defaultFile, $code, LOCK_EX);
    return ($okUser !== false || $okDefault !== false);
}

$config = loadServerAdminConfig();

// Handle GET: Verify active session or return authenticated owner info (never expose password publicly)
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $claims = verifyAdminToken();
    if (!$claims) {
        http_response_code(401);
        echo json_encode([
            'status' => 'error',
            'authenticated' => false,
            'message' => 'Authentication required.'
        ]);
        exit;
    }

    echo json_encode([
        'status' => 'success',
        'authenticated' => true,
        'userId' => $config['userId'],
        'updatedAt' => $config['updatedAt'] ?? ''
    ]);
    exit;
}

// Handle POST actions
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $rawInput = file_get_contents('php://input');
    $payload = json_decode($rawInput, true);

    if (!$payload || !is_array($payload)) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Invalid JSON input']);
        exit;
    }

    $action = $payload['action'] ?? 'login';

    // 1. LOGIN ACTION
    if ($action === 'login') {
        $inputId = trim(strtolower((string)($payload['userId'] ?? '')));
        $inputPwd = trim((string)($payload['password'] ?? ''));

        $validIds = ['admin', 'harsh', 'clipslab', 'harshit@5500'];
        if (!empty($config['userId'])) {
            $validIds[] = strtolower(trim($config['userId']));
        }

        $expectedPassword = trim((string)($config['password'] ?? ''));

        if (in_array($inputId, $validIds, true) && $expectedPassword !== '' && hash_equals($expectedPassword, $inputPwd)) {
            $token = issueAdminToken($config['userId']);
            echo json_encode([
                'status' => 'success',
                'authenticated' => true,
                'token' => $token,
                'userId' => $config['userId'],
                'message' => 'Login successful'
            ]);
            exit;
        }

        http_response_code(401);
        echo json_encode([
            'status' => 'error',
            'authenticated' => false,
            'message' => 'Invalid User ID or Password. Please try again.'
        ]);
        exit;
    }

    // 2. VERIFY TOKEN ACTION
    if ($action === 'verify') {
        $claims = requireAdminAuth();
        echo json_encode([
            'status' => 'success',
            'authenticated' => true,
            'userId' => $claims['sub'] ?? $config['userId'],
        ]);
        exit;
    }

    // 3. UPDATE CREDENTIALS ACTION (Requires valid owner token)
    if ($action === 'update') {
        requireAdminAuth();

        $newUserId = trim((string)($payload['newUserId'] ?? ''));
        $newPassword = trim((string)($payload['newPassword'] ?? ''));

        if ($newPassword === '' || strlen($newPassword) < 6) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Password must be at least 6 characters.']);
            exit;
        }

        $config['userId'] = $newUserId !== '' ? $newUserId : ($config['userId'] ?? 'admin');
        $config['password'] = $newPassword;
        $config['updatedAt'] = date('c');

        $saved = saveAdminConfig($userConfigFile, $defaultConfigFile, $config);

        if (!$saved) {
            http_response_code(500);
            echo json_encode([
                'status' => 'error',
                'message' => 'Could not save credentials. Check server file write permissions.'
            ]);
            exit;
        }

        $newToken = issueAdminToken($config['userId']);
        echo json_encode([
            'status' => 'success',
            'message' => 'Administrator credentials updated and saved permanently to backend server!',
            'userId' => $config['userId'],
            'token' => $newToken,
            'updatedAt' => $config['updatedAt']
        ]);
        exit;
    }

    // 4. GET AUTH INFO (Requires valid owner token)
    if ($action === 'get') {
        requireAdminAuth();
        echo json_encode([
            'status' => 'success',
            'userId' => $config['userId'],
            'updatedAt' => $config['updatedAt'] ?? ''
        ]);
        exit;
    }
}

http_response_code(405);
echo json_encode(['status' => 'error', 'message' => 'Method not allowed']);
exit;
