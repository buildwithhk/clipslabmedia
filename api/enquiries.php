<?php
/**
 * ClipsLab Media — Project Enquiries & Client Onboarding Database API
 * Supports:
 *   POST   /api/enquiries.php           (Public: validated booking enquiry submission)
 *   GET    /api/enquiries.php           (Owner Auth: list/filter/search enquiries)
 *   PATCH  /api/enquiries.php           (Owner Auth: update status, notes, pricing, delivery date, archive)
 *   DELETE /api/enquiries.php?id=...    (Owner Auth: delete enquiry)
 */

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Admin-Token');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/security.php';
require_once __DIR__ . '/phone_alert_helper.php';

const ALLOWED_SERVICES = [
    'Short-Form Video Editing',
    'Long-Form Video Editing',
    'AI Ad Production',
];

const ALLOWED_STATUSES = [
    'New Enquiry',
    'Contact Pending',
    'Call Scheduled',
    'Discussion Completed',
    'Proposal Sent',
    'Awaiting Client Approval',
    'Project Confirmed',
    'In Production',
    'Review',
    'Delivered',
    'Closed',
    'Not Proceeding',
];

function getDatabaseConnection(): PDO {
    $dsn = getenv('CLIPSLAB_DB_DSN');
    $dbUser = getenv('CLIPSLAB_DB_USER') ?: '';
    $dbPass = getenv('CLIPSLAB_DB_PASSWORD') ?: '';

    // Optional server-side PHP DB config (ignored by Git)
    $dbConfigFile = __DIR__ . '/db_config.user.php';
    if ((!$dsn || trim($dsn) === '') && file_exists($dbConfigFile)) {
        $cfg = @include $dbConfigFile;
        if (is_array($cfg) && !empty($cfg['dsn'])) {
            $dsn = $cfg['dsn'];
            $dbUser = $cfg['username'] ?? '';
            $dbPass = $cfg['password'] ?? '';
        }
    }

    if ($dsn && trim($dsn) !== '') {
        $pdo = new PDO($dsn, $dbUser, $dbPass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        ensureMySqlSchema($pdo);
        return $pdo;
    }

    $sqlitePath = getClipslabDataDir() . '/clipslab.sqlite';
    $pdo = new PDO('sqlite:' . $sqlitePath, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA journal_mode = WAL;');
    ensureSqliteSchema($pdo);
    return $pdo;
}

function ensureSqliteSchema(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS project_enquiries (
            id TEXT PRIMARY KEY,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT NOT NULL,
            company_name TEXT DEFAULT '',
            website TEXT DEFAULT '',
            client_type TEXT NOT NULL,
            service_type TEXT NOT NULL,
            project_requirements TEXT NOT NULL,
            budget TEXT NOT NULL,
            deadline TEXT NOT NULL,
            project_description TEXT NOT NULL,
            reference_links TEXT DEFAULT '',
            consultation_method TEXT NOT NULL,
            preferred_date TEXT DEFAULT '',
            preferred_time TEXT DEFAULT '',
            privacy_accepted INTEGER NOT NULL DEFAULT 1,
            status TEXT NOT NULL DEFAULT 'New Enquiry',
            consultation_notes TEXT DEFAULT '',
            proposed_pricing TEXT DEFAULT '',
            estimated_delivery_date TEXT DEFAULT '',
            consultation_completed INTEGER NOT NULL DEFAULT 0,
            archived INTEGER NOT NULL DEFAULT 0,
            ip_hash TEXT DEFAULT ''
        );
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS enquiry_rate_limits (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ip_hash TEXT NOT NULL,
            created_at INTEGER NOT NULL
        );
    ");
}

function ensureMySqlSchema(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS project_enquiries (
            id VARCHAR(64) PRIMARY KEY,
            created_at VARCHAR(40) NOT NULL,
            updated_at VARCHAR(40) NOT NULL,
            full_name VARCHAR(180) NOT NULL,
            email VARCHAR(190) NOT NULL,
            phone VARCHAR(60) NOT NULL,
            company_name VARCHAR(190) DEFAULT '',
            website VARCHAR(255) DEFAULT '',
            client_type VARCHAR(100) NOT NULL,
            service_type VARCHAR(100) NOT NULL,
            project_requirements LONGTEXT NOT NULL,
            budget VARCHAR(100) NOT NULL,
            deadline VARCHAR(100) NOT NULL,
            project_description TEXT NOT NULL,
            reference_links TEXT,
            consultation_method VARCHAR(60) NOT NULL,
            preferred_date VARCHAR(40) DEFAULT '',
            preferred_time VARCHAR(60) DEFAULT '',
            privacy_accepted TINYINT(1) NOT NULL DEFAULT 1,
            status VARCHAR(60) NOT NULL DEFAULT 'New Enquiry',
            consultation_notes TEXT,
            proposed_pricing VARCHAR(120) DEFAULT '',
            estimated_delivery_date VARCHAR(40) DEFAULT '',
            consultation_completed TINYINT(1) NOT NULL DEFAULT 0,
            archived TINYINT(1) NOT NULL DEFAULT 0,
            ip_hash VARCHAR(80) DEFAULT ''
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS enquiry_rate_limits (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            ip_hash VARCHAR(80) NOT NULL,
            created_at BIGINT NOT NULL,
            INDEX idx_ip_created (ip_hash, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ");
}

function checkRateLimit(PDO $pdo, string $ipHash, int $windowSeconds = 600, int $maxRequests = 5): bool {
    $cutoff = time() - $windowSeconds;
    $cleanup = $pdo->prepare('DELETE FROM enquiry_rate_limits WHERE created_at < :cutoff');
    $cleanup->execute([':cutoff' => $cutoff]);

    $countStmt = $pdo->prepare('SELECT COUNT(*) AS cnt FROM enquiry_rate_limits WHERE ip_hash = :ip_hash AND created_at >= :cutoff');
    $countStmt->execute([':ip_hash' => $ipHash, ':cutoff' => $cutoff]);
    $row = $countStmt->fetch();
    $count = (int) ($row['cnt'] ?? 0);

    if ($count >= $maxRequests) {
        return false;
    }

    $insert = $pdo->prepare('INSERT INTO enquiry_rate_limits (ip_hash, created_at) VALUES (:ip_hash, :created_at)');
    $insert->execute([':ip_hash' => $ipHash, ':created_at' => time()]);
    return true;
}

function generateReferenceId(PDO $pdo): string {
    $year = date('Y');
    for ($i = 0; $i < 6; $i++) {
        try {
            $suffix = strtoupper(substr(bin2hex(random_bytes(3)), 0, 4));
        } catch (Throwable $e) {
            $suffix = strtoupper(substr(md5(uniqid('', true)), 0, 4));
        }
        $candidate = "CLM-{$year}-{$suffix}";
        $stmt = $pdo->prepare('SELECT id FROM project_enquiries WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $candidate]);
        if (!$stmt->fetch()) {
            return $candidate;
        }
    }
    return "CLM-{$year}-" . strtoupper(substr(uniqid(), -5));
}

function formatEnquiryRow(array $row): array {
    $reqs = json_decode((string) ($row['project_requirements'] ?? '{}'), true);
    if (!is_array($reqs)) {
        $reqs = [];
    }
    return [
        'id' => $row['id'],
        'created_at' => $row['created_at'],
        'updated_at' => $row['updated_at'],
        'full_name' => $row['full_name'],
        'email' => $row['email'],
        'phone' => $row['phone'],
        'company_name' => $row['company_name'] ?? '',
        'website' => $row['website'] ?? '',
        'client_type' => $row['client_type'],
        'service_type' => $row['service_type'],
        'project_requirements' => $reqs,
        'budget' => $row['budget'],
        'deadline' => $row['deadline'],
        'project_description' => $row['project_description'],
        'reference_links' => $row['reference_links'] ?? '',
        'consultation_method' => $row['consultation_method'],
        'preferred_date' => $row['preferred_date'] ?? '',
        'preferred_time' => $row['preferred_time'] ?? '',
        'privacy_accepted' => (bool) ($row['privacy_accepted'] ?? true),
        'status' => $row['status'],
        'consultation_notes' => $row['consultation_notes'] ?? '',
        'proposed_pricing' => $row['proposed_pricing'] ?? '',
        'estimated_delivery_date' => $row['estimated_delivery_date'] ?? '',
        'consultation_completed' => (bool) ($row['consultation_completed'] ?? false),
        'archived' => (bool) ($row['archived'] ?? false),
    ];
}

function sendAgencyAndCustomerEmails(array $enquiry): array {
    $ownerEmail = trim((string) (getenv('CLIPSLAB_OWNER_EMAIL') ?: 'contact@clipslabmedia.com'));
    $fromEmail = trim((string) (getenv('CLIPSLAB_MAIL_FROM') ?: 'noreply@clipslabmedia.com'));

    $reqLines = [];
    foreach (($enquiry['project_requirements'] ?? []) as $key => $val) {
        if (is_array($val)) {
            $valStr = implode(', ', $val);
        } else {
            $valStr = (string) $val;
        }
        if (trim($valStr) !== '') {
            $label = ucwords(str_replace('_', ' ', (string) $key));
            $reqLines[] = "{$label}: {$valStr}";
        }
    }
    $reqSummary = count($reqLines) > 0 ? implode("\n", $reqLines) : 'Standard service specifications';

    // 1. Owner Notification Email
    $ownerSubject = "[{$enquiry['id']}] New Project Enquiry: {$enquiry['service_type']} — {$enquiry['full_name']}";
    $ownerBody = "New project enquiry received on ClipsLab Media\n"
        . "==================================================\n"
        . "Enquiry ID: {$enquiry['id']}\n"
        . "Status: {$enquiry['status']}\n"
        . "Customer Name: {$enquiry['full_name']}\n"
        . "Email: {$enquiry['email']}\n"
        . "Phone / WhatsApp: {$enquiry['phone']}\n"
        . "Company / Brand: " . ($enquiry['company_name'] ?: 'N/A') . "\n"
        . "Website / Profile: " . ($enquiry['website'] ?: 'N/A') . "\n"
        . "Client Type: {$enquiry['client_type']}\n"
        . "Selected Service: {$enquiry['service_type']}\n"
        . "Estimated Budget: {$enquiry['budget']}\n"
        . "Target Timeline: {$enquiry['deadline']}\n"
        . "Consultation Preference: {$enquiry['consultation_method']}\n"
        . "Requested Date / Time: " . ($enquiry['preferred_date'] ?: 'Flexible') . " | " . ($enquiry['preferred_time'] ?: 'Flexible') . "\n\n"
        . "Service-Specific Requirements:\n{$reqSummary}\n\n"
        . "Project Description:\n{$enquiry['project_description']}\n\n"
        . "Reference Links:\n" . ($enquiry['reference_links'] ?: 'None provided') . "\n";

    $ownerHeaders = "From: ClipsLab Media <{$fromEmail}>\r\n"
        . "Reply-To: {$enquiry['email']}\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n";

    $ownerMailSent = @mail($ownerEmail, $ownerSubject, $ownerBody, $ownerHeaders);

    // 2. Customer Acknowledgement Email
    $custSubject = "Enquiry Received ({$enquiry['id']}) — ClipsLab Media";
    $custBody = "Hi {$enquiry['full_name']},\n\n"
        . "Thank you for reaching out to ClipsLab Media! Your project enquiry has been received.\n\n"
        . "Enquiry Reference ID: {$enquiry['id']}\n"
        . "Selected Service: {$enquiry['service_type']}\n"
        . "Preferred Consultation Method: {$enquiry['consultation_method']}\n"
        . ($enquiry['preferred_date'] ? "Requested Consultation Date: {$enquiry['preferred_date']} ({$enquiry['preferred_time']})\n" : "")
        . "\nWhat Happens Next:\n"
        . "1. Our team will review your project brief and requirements.\n"
        . "2. We will contact you via {$enquiry['consultation_method']} or email to confirm consultation availability (your preferred time is a request, not a confirmed appointment).\n"
        . "3. After discussing scope and creative direction, we will share pricing, timeline, and formal confirmation details.\n\n"
        . "Need to add details? Reply to this email or write to {$ownerEmail} with your Reference ID ({$enquiry['id']}).\n\n"
        . "Best regards,\n"
        . "ClipsLab Media\n"
        . "https://clipslabmedia.com\n";

    $custHeaders = "From: ClipsLab Media <{$fromEmail}>\r\n"
        . "Reply-To: {$ownerEmail}\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n";

    $customerMailSent = @mail($enquiry['email'], $custSubject, $custBody, $custHeaders);

    // 3. Optional Google Apps Script Server-Side Webhook Forward
    $gasUrl = trim((string) (getenv('CLIPSLAB_GOOGLE_SCRIPT_URL') ?: ''));
    $gasSent = false;
    if ($gasUrl !== '' && function_exists('curl_init')) {
        $ch = curl_init($gasUrl);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 6,
            CURLOPT_HTTPHEADER => ['Content-Type: text/plain;charset=utf-8'],
            CURLOPT_POSTFIELDS => json_encode([
                'action' => 'bookingEnquiry',
                'name' => $enquiry['full_name'],
                'company' => $enquiry['company_name'],
                'projectType' => $enquiry['service_type'],
                'brief' => "Reference ID: {$enquiry['id']}\nPhone: {$enquiry['phone']}\nClient Type: {$enquiry['client_type']}\nBudget: {$enquiry['budget']} | Deadline: {$enquiry['deadline']}\nConsultation: {$enquiry['consultation_method']} ({$enquiry['preferred_date']} {$enquiry['preferred_time']})\n\n{$reqSummary}\n\n{$enquiry['project_description']}",
                'source' => 'Start a Project Booking Form',
                ...$enquiry,
            ]),
        ]);
        @curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        @curl_close($ch);
        $gasSent = ($code >= 200 && $code < 400);
    }

    return [
        'ownerMailSent' => (bool) $ownerMailSent,
        'customerMailSent' => (bool) $customerMailSent,
        'googleScriptSent' => $gasSent,
    ];
}

try {
    $pdo = getDatabaseConnection();
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => 'Database connection failed on server.',
    ]);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];

// PUBLIC: Submit new booking enquiry
if ($method === 'POST') {
    $raw = file_get_contents('php://input');
    $payload = json_decode($raw, true);

    if (!$payload || !is_array($payload)) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Invalid JSON request body.']);
        exit;
    }

    // Honeypot check
    if (!empty($payload['honeypot']) || !empty($payload['website_hp'])) {
        echo json_encode([
            'status' => 'success',
            'referenceId' => 'CLM-IGNORED',
            'ignored' => true,
        ]);
        exit;
    }

    $ipHash = hash('sha256', getClientIp() . '|' . getAuthSecret());
    if (!checkRateLimit($pdo, $ipHash, 600, 6)) {
        http_response_code(429);
        echo json_encode([
            'status' => 'error',
            'message' => 'Too many enquiry submissions from your network. Please wait a few minutes or email contact@clipslabmedia.com directly.',
        ]);
        exit;
    }

    $fullName = trim((string) ($payload['full_name'] ?? ''));
    $email = trim((string) ($payload['email'] ?? ''));
    $phone = trim((string) ($payload['phone'] ?? ''));
    $companyName = trim((string) ($payload['company_name'] ?? ''));
    $website = trim((string) ($payload['website'] ?? ''));
    $clientType = trim((string) ($payload['client_type'] ?? ''));
    $serviceType = trim((string) ($payload['service_type'] ?? ''));
    $budget = trim((string) ($payload['budget'] ?? ''));
    $deadline = trim((string) ($payload['deadline'] ?? ''));
    $projectDescription = trim((string) ($payload['project_description'] ?? ''));
    $referenceLinks = trim((string) ($payload['reference_links'] ?? ''));
    $consultationMethod = trim((string) ($payload['consultation_method'] ?? ''));
    $preferredDate = trim((string) ($payload['preferred_date'] ?? ''));
    $preferredTime = trim((string) ($payload['preferred_time'] ?? ''));
    $privacyAccepted = !empty($payload['privacy_accepted']);
    $projectRequirements = is_array($payload['project_requirements'] ?? null) ? $payload['project_requirements'] : [];

    // Server-side validation
    $errors = [];
    if (strlen($fullName) < 2) $errors[] = 'Full name is required.';
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors[] = 'A valid email address is required.';
    if (strlen(preg_replace('/\D+/', '', $phone)) < 7) $errors[] = 'A valid WhatsApp / phone number is required.';
    if ($clientType === '') $errors[] = 'Client type is required.';
    if (!in_array($serviceType, ALLOWED_SERVICES, true)) $errors[] = 'Valid service type is required.';
    if ($serviceType === 'AI Ad Production' && trim((string) ($projectRequirements['product_name'] ?? '')) === '') {
        $errors[] = 'Product / Brand Name is required for AI Ad Production.';
    }
    if ($budget === '') $errors[] = 'Estimated budget is required.';
    if ($deadline === '') $errors[] = 'Project timeline is required.';
    if (strlen($projectDescription) < 5) $errors[] = 'Please provide additional project details.';
    if ($consultationMethod === '') $errors[] = 'Preferred consultation method is required.';
    if (!$privacyAccepted) $errors[] = 'Privacy policy acceptance is required.';

    if (count($errors) > 0) {
        http_response_code(422);
        echo json_encode([
            'status' => 'error',
            'message' => $errors[0],
            'errors' => $errors,
        ]);
        exit;
    }

    $refId = generateReferenceId($pdo);
    $now = date('c');

    $stmt = $pdo->prepare("
        INSERT INTO project_enquiries (
            id, created_at, updated_at, full_name, email, phone, company_name, website,
            client_type, service_type, project_requirements, budget, deadline,
            project_description, reference_links, consultation_method, preferred_date,
            preferred_time, privacy_accepted, status, ip_hash
        ) VALUES (
            :id, :created_at, :updated_at, :full_name, :email, :phone, :company_name, :website,
            :client_type, :service_type, :project_requirements, :budget, :deadline,
            :project_description, :reference_links, :consultation_method, :preferred_date,
            :preferred_time, :privacy_accepted, :status, :ip_hash
        )
    ");

    $stmt->execute([
        ':id' => $refId,
        ':created_at' => $now,
        ':updated_at' => $now,
        ':full_name' => $fullName,
        ':email' => $email,
        ':phone' => $phone,
        ':company_name' => $companyName,
        ':website' => $website,
        ':client_type' => $clientType,
        ':service_type' => $serviceType,
        ':project_requirements' => json_encode($projectRequirements, JSON_UNESCAPED_UNICODE),
        ':budget' => $budget,
        ':deadline' => $deadline,
        ':project_description' => $projectDescription,
        ':reference_links' => $referenceLinks,
        ':consultation_method' => $consultationMethod,
        ':preferred_date' => $preferredDate,
        ':preferred_time' => $preferredTime,
        ':privacy_accepted' => 1,
        ':status' => 'New Enquiry',
        ':ip_hash' => $ipHash,
    ]);

    $savedRow = [
        'id' => $refId,
        'created_at' => $now,
        'updated_at' => $now,
        'full_name' => $fullName,
        'email' => $email,
        'phone' => $phone,
        'company_name' => $companyName,
        'website' => $website,
        'client_type' => $clientType,
        'service_type' => $serviceType,
        'project_requirements' => $projectRequirements,
        'budget' => $budget,
        'deadline' => $deadline,
        'project_description' => $projectDescription,
        'reference_links' => $referenceLinks,
        'consultation_method' => $consultationMethod,
        'preferred_date' => $preferredDate,
        'preferred_time' => $preferredTime,
        'privacy_accepted' => true,
        'status' => 'New Enquiry',
        'consultation_notes' => '',
        'proposed_pricing' => '',
        'estimated_delivery_date' => '',
        'consultation_completed' => false,
        'archived' => false,
    ];

    $notifications = sendAgencyAndCustomerEmails($savedRow);
    $phoneAlerts = dispatchPhoneAlerts($savedRow);
    $notifications['phoneAlertSent'] = Boolean(
        ($phoneAlerts['ntfySent'] ?? false) ||
        ($phoneAlerts['telegramSent'] ?? false) ||
        ($phoneAlerts['webhookSent'] ?? false)
    );

    http_response_code(201);
    echo json_encode([
        'status' => 'success',
        'referenceId' => $refId,
        'enquiry' => $savedRow,
        'notifications' => $notifications,
    ]);
    exit;
}

// PROTECTED ADMIN ROUTES: Require valid signed owner token
requireAdminAuth();

if ($method === 'GET') {
    $service = trim((string) ($_GET['service'] ?? ''));
    $status = trim((string) ($_GET['status'] ?? ''));
    $search = trim((string) ($_GET['search'] ?? ''));
    $archivedParam = $_GET['archived'] ?? '0';

    $where = [];
    $params = [];

    if ($archivedParam === '1' || $archivedParam === 'true') {
        $where[] = 'archived = 1';
    } elseif ($archivedParam === 'all') {
        // include all
    } else {
        $where[] = 'archived = 0';
    }

    if ($service !== '' && $service !== 'All') {
        $where[] = 'service_type = :service';
        $params[':service'] = $service;
    }

    if ($status !== '' && $status !== 'All') {
        $where[] = 'status = :status';
        $params[':status'] = $status;
    }

    if ($search !== '') {
        $where[] = '(LOWER(full_name) LIKE :search OR LOWER(email) LIKE :search OR LOWER(company_name) LIKE :search OR LOWER(id) LIKE :search)';
        $params[':search'] = '%' . strtolower($search) . '%';
    }

    $sql = 'SELECT * FROM project_enquiries';
    if (count($where) > 0) {
        $sql .= ' WHERE ' . implode(' AND ', $where);
    }
    $sql .= ' ORDER BY created_at DESC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    $enquiries = array_map('formatEnquiryRow', $rows);

    echo json_encode([
        'status' => 'success',
        'enquiries' => $enquiries,
        'total' => count($enquiries),
    ]);
    exit;
}

if ($method === 'PATCH') {
    $raw = file_get_contents('php://input');
    $payload = json_decode($raw, true);

    if (!$payload || !is_array($payload) || empty($payload['id'])) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Enquiry ID is required.']);
        exit;
    }

    $id = trim((string) $payload['id']);
    $fields = [];
    $params = [':id' => $id, ':updated_at' => date('c')];

    if (isset($payload['status'])) {
        $newStatus = trim((string) $payload['status']);
        if (!in_array($newStatus, ALLOWED_STATUSES, true)) {
            http_response_code(422);
            echo json_encode(['status' => 'error', 'message' => 'Invalid status value.']);
            exit;
        }
        $fields[] = 'status = :status';
        $params[':status'] = $newStatus;
    }

    if (array_key_exists('consultation_notes', $payload)) {
        $fields[] = 'consultation_notes = :consultation_notes';
        $params[':consultation_notes'] = trim((string) $payload['consultation_notes']);
    }

    if (array_key_exists('proposed_pricing', $payload)) {
        $fields[] = 'proposed_pricing = :proposed_pricing';
        $params[':proposed_pricing'] = trim((string) $payload['proposed_pricing']);
    }

    if (array_key_exists('estimated_delivery_date', $payload)) {
        $fields[] = 'estimated_delivery_date = :estimated_delivery_date';
        $params[':estimated_delivery_date'] = trim((string) $payload['estimated_delivery_date']);
    }

    if (array_key_exists('consultation_completed', $payload)) {
        $fields[] = 'consultation_completed = :consultation_completed';
        $params[':consultation_completed'] = !empty($payload['consultation_completed']) ? 1 : 0;
    }

    if (array_key_exists('archived', $payload)) {
        $fields[] = 'archived = :archived';
        $params[':archived'] = !empty($payload['archived']) ? 1 : 0;
    }

    if (count($fields) === 0) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'No updatable fields provided.']);
        exit;
    }

    $fields[] = 'updated_at = :updated_at';
    $sql = 'UPDATE project_enquiries SET ' . implode(', ', $fields) . ' WHERE id = :id';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    $fetchStmt = $pdo->prepare('SELECT * FROM project_enquiries WHERE id = :id LIMIT 1');
    $fetchStmt->execute([':id' => $id]);
    $row = $fetchStmt->fetch();

    if (!$row) {
        http_response_code(404);
        echo json_encode(['status' => 'error', 'message' => 'Enquiry not found.']);
        exit;
    }

    echo json_encode([
        'status' => 'success',
        'enquiry' => formatEnquiryRow($row),
    ]);
    exit;
}

if ($method === 'DELETE') {
    $id = trim((string) ($_GET['id'] ?? ''));
    if ($id === '') {
        $raw = file_get_contents('php://input');
        $payload = json_decode($raw, true);
        $id = trim((string) ($payload['id'] ?? ''));
    }

    if ($id === '') {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Enquiry ID is required.']);
        exit;
    }

    $stmt = $pdo->prepare('DELETE FROM project_enquiries WHERE id = :id');
    $stmt->execute([':id' => $id]);

    echo json_encode([
        'status' => 'success',
        'deletedId' => $id,
    ]);
    exit;
}

http_response_code(405);
echo json_encode(['status' => 'error', 'message' => 'Method not allowed']);
exit;
