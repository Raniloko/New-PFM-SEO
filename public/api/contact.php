<?php
/**
 * Kontaktformular-Endpunkt für das All-Inkl Hosting (PHP).
 * Ersetzt die frühere Next.js/Resend-API-Route (/api/contact).
 *
 * Versand über die PHP-Funktion mail() des All-Inkl Servers.
 * Voraussetzung: Die Absenderadresse ($FROM_EMAIL) gehört zu einer Domain,
 * die im selben All-Inkl Account liegt (am besten als Postfach anlegen).
 */

// ---------------------------------------------------------------------------
// Konfiguration
// ---------------------------------------------------------------------------
$FROM_EMAIL = 'noreply@profacilitymanagement.de';
$FROM_NAME  = 'Pro Facility Management';
$RECIPIENTS = ['tidiane.traore@web.de', 'hanibam00@gmail.com'];
$SEND_CONFIRMATION = true;   // Bestätigungsmail an den Absender
$RATE_LIMIT_SECONDS = 30;    // Mindestabstand zwischen zwei Anfragen pro IP

// ---------------------------------------------------------------------------
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function respond(int $status, array $payload): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function clean_header(string $value): string
{
    // Verhindert Header-Injection (Zeilenumbrüche in Betreff/Name)
    return trim(str_replace(["\r", "\n", "%0a", "%0d"], ' ', $value));
}

function encode_header(string $value): string
{
    return '=?UTF-8?B?' . base64_encode($value) . '?=';
}

function e(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function send_html_mail(string $to, string $subject, string $html, string $fromEmail, string $fromName, ?string $replyTo = null): bool
{
    $headers = [
        'MIME-Version: 1.0',
        'Content-Type: text/html; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
        'From: ' . encode_header($fromName) . ' <' . $fromEmail . '>',
        'X-Mailer: PHP',
    ];
    if ($replyTo) {
        $headers[] = 'Reply-To: ' . $replyTo;
    }
    return mail(
        $to,
        encode_header($subject),
        chunk_split(base64_encode($html)),
        implode("\r\n", $headers),
        '-f' . $fromEmail
    );
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, ['error' => 'Methode nicht erlaubt.']);
}

$raw = file_get_contents('php://input');
$body = json_decode($raw ?: '', true);
if (!is_array($body)) {
    $body = $_POST; // Fallback für klassische Formular-Posts
}

$name    = trim((string)($body['name'] ?? ''));
$email   = trim((string)($body['email'] ?? ''));
$subject = trim((string)($body['subject'] ?? ''));
$message = trim((string)($body['message'] ?? ''));
$honeypot = trim((string)($body['website'] ?? ''));

// Spam-Bots füllen das versteckte Feld "website" aus -> stillschweigend "Erfolg"
if ($honeypot !== '') {
    respond(200, ['success' => true, 'message' => 'Vielen Dank für Ihre Nachricht!']);
}

// Validierung (identisch zur bisherigen API-Route)
if (mb_strlen($name) < 2) {
    respond(400, ['error' => 'Bitte geben Sie Ihren vollständigen Namen ein (mind. 2 Zeichen).']);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(400, ['error' => 'Bitte geben Sie eine gültige E-Mail-Adresse ein.']);
}
if (mb_strlen($subject) < 3) {
    respond(400, ['error' => 'Bitte geben Sie einen Betreff ein (mind. 3 Zeichen).']);
}
if (mb_strlen($message) < 10) {
    respond(400, ['error' => 'Bitte geben Sie eine Nachricht ein (mind. 10 Zeichen).']);
}

// Einfaches Rate-Limit pro IP (Dateien im temporären Verzeichnis)
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$rateFile = rtrim(sys_get_temp_dir(), '/') . '/pfm_contact_' . md5($ip);
if (is_file($rateFile) && (time() - (int)@filemtime($rateFile)) < $RATE_LIMIT_SECONDS) {
    respond(429, ['error' => 'Bitte warten Sie einen Moment, bevor Sie eine weitere Nachricht senden.']);
}
@touch($rateFile);

// Bereinigen & kürzen
$name    = mb_substr(clean_header($name), 0, 100);
$email   = mb_strtolower(mb_substr(clean_header($email), 0, 200));
$subject = mb_substr(clean_header($subject), 0, 200);
$message = mb_substr($message, 0, 2000);
$now     = date('d.m.Y, H:i:s');

$businessHtml = '
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #333; border-bottom: 2px solid #0066cc; padding-bottom: 10px;">Neue Kontaktanfrage</h2>
  <div style="background-color: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
    <p style="margin: 10px 0;"><strong>Name:</strong> ' . e($name) . '</p>
    <p style="margin: 10px 0;"><strong>E-Mail:</strong> <a href="mailto:' . e($email) . '">' . e($email) . '</a></p>
    <p style="margin: 10px 0;"><strong>Betreff:</strong> ' . e($subject) . '</p>
  </div>
  <div style="margin: 20px 0;">
    <h3 style="color: #333; margin-top: 0;">Nachricht:</h3>
    <p style="white-space: pre-wrap; color: #666; line-height: 1.6;">' . nl2br(e($message)) . '</p>
  </div>
  <div style="border-top: 1px solid #ddd; padding-top: 15px; margin-top: 30px; font-size: 12px; color: #999;">
    <p>Diese E-Mail wurde automatisch vom Kontaktformular auf profacilitymanagement.de versendet.</p>
    <p>Absender-IP: ' . e($ip) . '</p>
    <p>Zeitstempel: ' . e($now) . '</p>
  </div>
</div>';

$sent = send_html_mail(
    implode(', ', $RECIPIENTS),
    'Neue Kontaktanfrage: ' . $subject,
    $businessHtml,
    $FROM_EMAIL,
    $FROM_NAME,
    $email
);

if (!$sent) {
    error_log('[contact.php] mail() an Empfänger fehlgeschlagen');
    respond(500, ['error' => 'Die E-Mail konnte nicht versendet werden. Bitte versuchen Sie es später erneut oder kontaktieren Sie uns per Telefon.']);
}

if ($SEND_CONFIRMATION) {
    $confirmationHtml = '
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #333;">Vielen Dank für Ihre Kontaktaufnahme</h2>
  <p style="color: #666; line-height: 1.6;">Hallo ' . e($name) . ',</p>
  <p style="color: #666; line-height: 1.6;">wir haben Ihre Nachricht erhalten und werden uns innerhalb von 24 Stunden bei Ihnen melden.</p>
  <div style="background-color: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0;">
    <p style="margin: 5px 0; color: #666;"><strong>Ihr Anliegen:</strong> ' . e($subject) . '</p>
    <p style="margin: 5px 0; color: #666;"><strong>Nachricht eingegangen:</strong> ' . e($now) . '</p>
  </div>
  <p style="color: #666; line-height: 1.6;">
    Falls Sie dringende Fragen haben, erreichen Sie uns jederzeit unter:<br/>
    <strong>Telefon:</strong> <a href="tel:+4915214861221" style="color: #0066cc; text-decoration: none;">+49 1521 4861221</a><br/>
    <strong>E-Mail:</strong> <a href="mailto:info@profacilitymanagement.de" style="color: #0066cc; text-decoration: none;">info@profacilitymanagement.de</a>
  </p>
  <p style="color: #666; line-height: 1.6; margin-top: 30px;">Freundliche Grüße<br/><strong>Pro Facility Management</strong></p>
  <div style="border-top: 1px solid #ddd; padding-top: 15px; margin-top: 30px; font-size: 11px; color: #999;">
    <p>Pro Facility Management UG (haftungsbeschränkt)<br/>Ostlandstraße 5, 63796 Kahl am Main<br/>
    <a href="https://www.profacilitymanagement.de" style="color: #0066cc;">www.profacilitymanagement.de</a></p>
  </div>
</div>';

    if (!send_html_mail($email, 'Pro Facility Management - Wir haben Ihre Nachricht erhalten', $confirmationHtml, $FROM_EMAIL, $FROM_NAME)) {
        error_log('[contact.php] Bestätigungsmail fehlgeschlagen');
    }
}

respond(200, [
    'success' => true,
    'message' => 'Vielen Dank für Ihre Nachricht! Wir haben eine Bestätigungsemail an Ihre Adresse gesendet und werden uns innerhalb von 24 Stunden bei Ihnen melden.',
]);
