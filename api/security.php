<?php
/**
 * ClipsLab Media — Backend Security, Token Auth & Config Helpers
 */

if (!defined('AUTH_INCLUDED')) {
    define('AUTH_INCLUDED', true);
}

function getClipslabDataDir(): string {
    $dir = __DIR__ . '/data';
    if (!is_dir($dir)) {
        @mkdir($dir, 0750, true);
    }
    return $dir;
}

function getAuthSecret(): string {
    $envSecret = getenv('CLIPSLAB_AUTH_SECRET');
    if (is_string($envSecret) && strlen(trim($envSecret)) >= 24) {
        return trim($envSecret);
    }

    $secretFile = getClipslabDataDir() . '/.auth_secret';
    if (file_exists($secretFile)) {
        $stored = trim((string) @file_get_contents($secretFile));
        if (strlen($stored) >= 24) {
            return $stored;
        }
    }

    try {
        $generated = bin2hex(random_bytes(32));
    } catch (Throwable $e) {
        $generated = hash('sha256', uniqid('clipslab_', true) . __DIR__);
    }
    @file_put_contents($secretFile, $generated, LOCK_EX);
    return $generated;
}

function loadServerAdminConfig(): array {
    $envUser = getenv('CLIPSLAB_ADMIN_USER');
    $envPass = getenv('CLIPSLAB_ADMIN_PASSWORD');

    $userFile = __DIR__ . '/admin_config.user.php';
    $defaultFile = __DIR__ . '/admin_config.php';

    if (!file_exists($userFile) && file_exists($defaultFile)) {
        @copy($defaultFile, $userFile);
    }

    $cfg = [];
    if (file_exists($userFile)) {
        $loaded = @include $userFile;
        if (is_array($loaded)) {
            $cfg = $loaded;
        }
    }
    if (empty($cfg['password']) && file_exists($defaultFile)) {
        $loaded = @include $defaultFile;
        if (is_array($loaded)) {
            $cfg = $loaded;
        }
    }

    return [
        'userId' => ($envUser && trim($envUser) !== '') ? trim($envUser) : ($cfg['userId'] ?? 'harshit@5500'),
        'password' => ($envPass && trim($envPass) !== '') ? trim($envPass) : ($cfg['password'] ?? 'Harshit@#PUKU8924'),
        'updatedAt' => $cfg['updatedAt'] ?? date('c'),
    ];
}

function base64UrlEncode(string $data): string {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode(string $data): string {
    $remainder = strlen($data) % 4;
    if ($remainder) {
        $data .= str_repeat('=', 4 - $remainder);
    }
    return base64_decode(strtr($data, '-_', '+/')) ?: '';
}

function issueAdminToken(string $userId, int $ttlSeconds = 43200): string {
    $payload = [
        'sub' => $userId,
        'role' => 'owner',
        'iat' => time(),
        'exp' => time() + $ttlSeconds,
    ];
    $encoded = base64UrlEncode(json_encode($payload));
    $sig = hash_hmac('sha256', $encoded, getAuthSecret(), true);
    return $encoded . '.' . base64UrlEncode($sig);
}

function extractBearerToken(): string {
    $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (preg_match('/Bearer\s+(.+)$/i', $authHeader, $matches)) {
        return trim($matches[1]);
    }
    $customHeader = $_SERVER['HTTP_X_ADMIN_TOKEN'] ?? '';
    if ($customHeader !== '') {
        return trim($customHeader);
    }
    return '';
}

function verifyAdminToken(?string $token = null): ?array {
    $tok = $token !== null ? trim($token) : extractBearerToken();
    if ($tok === '' || strpos($tok, '.') === false) {
        return null;
    }

    [$encoded, $sigEncoded] = explode('.', $tok, 2);
    $expectedSig = base64UrlEncode(hash_hmac('sha256', $encoded, getAuthSecret(), true));
    if (!hash_equals($expectedSig, $sigEncoded)) {
        return null;
    }

    $decoded = json_decode(base64UrlDecode($encoded), true);
    if (!is_array($decoded) || ($decoded['exp'] ?? 0) < time()) {
        return null;
    }

    return $decoded;
}

function requireAdminAuth(): array {
    $claims = verifyAdminToken();
    if (!$claims) {
        http_response_code(401);
        echo json_encode([
            'status' => 'error',
            'message' => 'Unauthorized. Owner authentication required.',
        ]);
        exit;
    }
    return $claims;
}

function getClientIp(): string {
    $candidates = [
        $_SERVER['HTTP_CF_CONNECTING_IP'] ?? '',
        $_SERVER['HTTP_X_FORWARDED_FOR'] ?? '',
        $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0',
    ];
    foreach ($candidates as $raw) {
        if (trim($raw) !== '') {
            $parts = explode(',', $raw);
            return trim($parts[0]);
        }
    }
    return '0.0.0.0';
}
