<?php
/**
 * ClipsLab Media — Phone Push Alert Configuration & Dispatch Helpers
 * Supports:
 *   1. ntfy (https://ntfy.sh — free iOS & Android app push alerts)
 *   2. Telegram Bot (instant phone chat alert)
 *   3. Custom Webhook URL (WhatsApp/SMS gateway, Make, Zapier, Discord, etc.)
 */

require_once __DIR__ . '/security.php';

function getPhoneAlertConfigPath(): string {
    return getClipslabDataDir() . '/phone_alerts.json';
}

function getDefaultPhoneAlertConfig(): array {
    return [
        'enabled' => false,
        'ntfyServer' => 'https://ntfy.sh',
        'ntfyTopic' => '',
        'telegramBotToken' => '',
        'telegramChatId' => '',
        'webhookUrl' => '',
        'updatedAt' => '',
    ];
}

function loadPhoneAlertConfig(): array {
    $file = getPhoneAlertConfigPath();
    $defaults = getDefaultPhoneAlertConfig();
    if (!file_exists($file)) {
        return $defaults;
    }
    $raw = @file_get_contents($file);
    if (!$raw) {
        return $defaults;
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        return $defaults;
    }

    return [
        'enabled' => !empty($decoded['enabled']),
        'ntfyServer' => rtrim((string) ($decoded['ntfyServer'] ?? 'https://ntfy.sh'), '/') ?: 'https://ntfy.sh',
        'ntfyTopic' => trim((string) ($decoded['ntfyTopic'] ?? '')),
        'telegramBotToken' => trim((string) ($decoded['telegramBotToken'] ?? '')),
        'telegramChatId' => trim((string) ($decoded['telegramChatId'] ?? '')),
        'webhookUrl' => trim((string) ($decoded['webhookUrl'] ?? '')),
        'updatedAt' => (string) ($decoded['updatedAt'] ?? ''),
    ];
}

function savePhoneAlertConfig(array $input): array {
    $ntfyServer = rtrim(trim((string) ($input['ntfyServer'] ?? 'https://ntfy.sh')), '/');
    if ($ntfyServer === '' || !preg_match('#^https?://#i', $ntfyServer)) {
        $ntfyServer = 'https://ntfy.sh';
    }

    $rawTopic = trim((string) ($input['ntfyTopic'] ?? ''));
    // Allow pasting a full ntfy URL like https://ntfy.sh/my-topic
    if (preg_match('#^(https?://[^/]+)/(.+)$#i', $rawTopic, $m)) {
        $ntfyServer = rtrim($m[1], '/');
        $rawTopic = trim($m[2], '/');
    }
    $ntfyTopic = preg_replace('/[^a-zA-Z0-9_-]/', '', $rawTopic) ?: '';

    $webhookUrl = trim((string) ($input['webhookUrl'] ?? ''));
    if ($webhookUrl !== '' && !preg_match('#^https?://#i', $webhookUrl)) {
        $webhookUrl = '';
    }

    $config = [
        'enabled' => !empty($input['enabled']),
        'ntfyServer' => $ntfyServer,
        'ntfyTopic' => $ntfyTopic,
        'telegramBotToken' => trim((string) ($input['telegramBotToken'] ?? '')),
        'telegramChatId' => trim((string) ($input['telegramChatId'] ?? '')),
        'webhookUrl' => $webhookUrl,
        'updatedAt' => date('c'),
    ];

    @file_put_contents(
        getPhoneAlertConfigPath(),
        json_encode($config, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES),
        LOCK_EX
    );

    return $config;
}

function httpPostRequest(string $url, string $body, array $headers = [], int $timeout = 6): array {
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => $timeout,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_POSTFIELDS => $body,
        ]);
        $resp = @curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        @curl_close($ch);
        return ['ok' => ($code >= 200 && $code < 300), 'code' => $code, 'body' => (string) $resp];
    }

    $headerStr = implode("\r\n", $headers);
    $ctx = stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => $headerStr,
            'content' => $body,
            'timeout' => $timeout,
            'ignore_errors' => true,
        ],
    ]);
    $resp = @file_get_contents($url, false, $ctx);
    $statusLine = $http_response_header[0] ?? '';
    preg_match('/\s(\d{3})\s/', $statusLine, $m);
    $code = isset($m[1]) ? (int) $m[1] : 0;
    return ['ok' => ($code >= 200 && $code < 300), 'code' => $code, 'body' => (string) $resp];
}

function dispatchPhoneAlerts(array $enquiry, ?array $overrideConfig = null, bool $forceSend = false): array {
    $cfg = $overrideConfig !== null ? $overrideConfig : loadPhoneAlertConfig();
    if (!$forceSend && empty($cfg['enabled'])) {
        return ['skipped' => true, 'ntfySent' => false, 'telegramSent' => false, 'webhookSent' => false];
    }

    $fullName = trim((string) ($enquiry['full_name'] ?? 'New Lead'));
    $service = trim((string) ($enquiry['service_type'] ?? 'Project Enquiry'));
    $budget = trim((string) ($enquiry['budget'] ?? 'TBD'));
    $phone = trim((string) ($enquiry['phone'] ?? ''));
    $method = trim((string) ($enquiry['consultation_method'] ?? ''));
    $refId = trim((string) ($enquiry['id'] ?? 'CLM'));
    $company = trim((string) ($enquiry['company_name'] ?? ''));

    $title = "New Enquiry: {$fullName}";
    $lines = array_filter([
        "Service: {$service}",
        "Budget: {$budget}",
        $phone !== '' ? "Phone / WhatsApp: {$phone}" : '',
        $company !== '' ? "Brand: {$company}" : '',
        $method !== '' ? "Consultation: {$method}" : '',
        "Ref: {$refId}",
    ]);
    $message = implode("\n", $lines);

    $ntfySent = false;
    $telegramSent = false;
    $webhookSent = false;

    // 1. ntfy Push Alert
    if (!empty($cfg['ntfyTopic'])) {
        $ntfyUrl = rtrim($cfg['ntfyServer'], '/') . '/' . rawurlencode($cfg['ntfyTopic']);
        $res = httpPostRequest($ntfyUrl, $message, [
            'Content-Type: text/plain; charset=utf-8',
            'Title: ' . str_replace(["\r", "\n"], ' ', $title),
            'Priority: high',
            'Tags: bell,clapper',
            'Click: https://clipslabmedia.com/#admin',
        ]);
        $ntfySent = $res['ok'];
    }

    // 2. Telegram Bot Alert
    if (!empty($cfg['telegramBotToken']) && !empty($cfg['telegramChatId'])) {
        $tgUrl = 'https://api.telegram.org/bot' . rawurlencode($cfg['telegramBotToken']) . '/sendMessage';
        $tgPayload = json_encode([
            'chat_id' => $cfg['telegramChatId'],
            'text' => "🔔 *{$title}*\n\n{$message}\n\nOpen Admin: https://clipslabmedia.com/#admin",
            'parse_mode' => 'Markdown',
            'disable_web_page_preview' => true,
        ]);
        $res = httpPostRequest($tgUrl, (string) $tgPayload, ['Content-Type: application/json']);
        $telegramSent = $res['ok'];
    }

    // 3. Custom Webhook Alert
    if (!empty($cfg['webhookUrl'])) {
        $hookPayload = json_encode([
            'event' => 'new_enquiry',
            'title' => $title,
            'message' => $message,
            'enquiry' => $enquiry,
            'sentAt' => date('c'),
        ]);
        $res = httpPostRequest($cfg['webhookUrl'], (string) $hookPayload, ['Content-Type: application/json']);
        $webhookSent = $res['ok'];
    }

    return [
        'skipped' => false,
        'ntfySent' => $ntfySent,
        'telegramSent' => $telegramSent,
        'webhookSent' => $webhookSent,
    ];
}
