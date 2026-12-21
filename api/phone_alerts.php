<?php
/**
 * ClipsLab Media — Phone Push Alert Configuration API
 *   GET  /api/phone_alerts.php          (Owner Auth: read current config)
 *   POST /api/phone_alerts.php          (Owner Auth: save config or send test phone alert)
 */

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Admin-Token');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/phone_alert_helper.php';
requireAdminAuth();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    echo json_encode([
        'status' => 'success',
        'config' => loadPhoneAlertConfig(),
    ]);
    exit;
}

if ($method === 'POST') {
    $raw = file_get_contents('php://input');
    $payload = json_decode($raw, true);

    if (!is_array($payload)) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Invalid JSON input.']);
        exit;
    }

    $action = trim((string) ($payload['action'] ?? 'save'));
    $incomingConfig = isset($payload['config']) && is_array($payload['config']) ? $payload['config'] : $payload;

    if ($action === 'test') {
        $cfg = savePhoneAlertConfig($incomingConfig);
        $sampleEnquiry = isset($payload['enquiry']) && is_array($payload['enquiry'])
            ? $payload['enquiry']
            : [
                'id' => 'TEST-' . strtoupper(substr(md5((string) microtime(true)), 0, 4)),
                'full_name' => 'Test Phone Alert',
                'service_type' => 'AI Ad Production',
                'budget' => '₹25,000 - ₹50,000',
                'phone' => '+91 9876543210',
                'company_name' => 'ClipsLab Media',
                'consultation_method' => 'Phone Call',
            ];

        $results = dispatchPhoneAlerts($sampleEnquiry, $cfg, true);

        echo json_encode([
            'status' => 'success',
            'config' => $cfg,
            'results' => $results,
        ]);
        exit;
    }

    $saved = savePhoneAlertConfig($incomingConfig);
    echo json_encode([
        'status' => 'success',
        'config' => $saved,
        'message' => 'Phone alert settings saved.',
    ]);
    exit;
}

http_response_code(405);
echo json_encode(['status' => 'error', 'message' => 'Method not allowed']);
exit;
