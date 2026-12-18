import { createFileRoute } from "@tanstack/react-router";

interface ContactFormData {
  name: string;
  email: string;
  subject: string;
  message: string;
  captchaToken?: string;
  website?: string;
  elapsedMs?: number;
}

// Einfaches In-Memory-Rate-Limit (pro Instanz): max. 3 Anfragen / 10 Minuten / IP
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 3;
const rateLimitStore = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const hits = (rateLimitStore.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  hits.push(now);
  rateLimitStore.set(ip, hits);
  return hits.length > RATE_LIMIT_MAX;
}

async function verifyCaptcha(token: string | undefined, secret: string, ip: string) {
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token, remoteip: ip });
  const res = await fetch("https://api.hcaptcha.com/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  if (!res.ok) return false;
  const result = (await res.json()) as { success?: boolean };
  return result.success === true;
}

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const RECIPIENTS = ["info@profacilitymanagement.de"];
const FROM_EMAIL = "noreply@profacilitymanagement.de";

async function sendEmail(apiKey: string, payload: Record<string, unknown>) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`Resend request failed [${response.status}]: ${errorBody}`);
    throw new Error(`Resend request failed [${response.status}]: ${errorBody}`);
  }

  return response.json();
}

export const Route = createFileRoute("/api/public/contact")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as ContactFormData;
          const { name, email, subject, message } = body ?? {};

          const ip =
            request.headers.get("cf-connecting-ip") ??
            request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
            "unknown";

          // 1) Honeypot: nur Bots füllen dieses Feld aus
          if (body?.website && body.website.trim().length > 0) {
            return json({ success: true, message: "Vielen Dank für Ihre Nachricht!" }, 200);
          }

          // 2) Zeit-Falle: Formular in unter 3 Sekunden abgeschickt
          if (typeof body?.elapsedMs === "number" && body.elapsedMs < 3000) {
            return json(
              { error: "Bitte nehmen Sie sich einen Moment Zeit und senden Sie das Formular erneut." },
              400,
            );
          }

          // 3) Rate-Limit pro IP
          if (isRateLimited(ip)) {
            return json(
              { error: "Zu viele Anfragen. Bitte versuchen Sie es in einigen Minuten erneut." },
              429,
            );
          }

          // 4) hCaptcha (sofern konfiguriert)
          const captchaSecret = process.env["HCAPTCHA_SECRET_KEY"];
          if (captchaSecret) {
            const captchaOk = await verifyCaptcha(body?.captchaToken, captchaSecret, ip);
            if (!captchaOk) {
              return json(
                { error: "Die Spam-Prüfung war nicht erfolgreich. Bitte bestätigen Sie das Captcha erneut." },
                400,
              );
            }
          }

          if (!name || name.trim().length < 2) {
            return json(
              { error: "Bitte geben Sie Ihren vollständigen Namen ein (mind. 2 Zeichen)." },
              400,
            );
          }
          if (!email || !validateEmail(email)) {
            return json({ error: "Bitte geben Sie eine gültige E-Mail-Adresse ein." }, 400);
          }
          if (!subject || subject.trim().length < 3) {
            return json({ error: "Bitte geben Sie einen Betreff ein (mind. 3 Zeichen)." }, 400);
          }
          if (!message || message.trim().length < 10) {
            return json({ error: "Bitte geben Sie eine Nachricht ein (mind. 10 Zeichen)." }, 400);
          }

          const data = {
            name: name.trim().slice(0, 100),
            email: email.trim().toLowerCase().slice(0, 200),
            subject: subject.trim().slice(0, 200),
            message: message.trim().slice(0, 2000),
          };

          const apiKey = process.env["RESEND_API_KEY"];
          if (!apiKey) {
            console.error("RESEND_API_KEY ist nicht gesetzt");
            return json(
              {
                error:
                  "E-Mail-Service ist nicht konfiguriert. Bitte kontaktieren Sie uns direkt per Telefon.",
              },
              500,
            );
          }

          const timestamp = new Date().toLocaleString("de-DE");

          await sendEmail(apiKey, {
            from: FROM_EMAIL,
            to: RECIPIENTS,
            reply_to: data.email,
            subject: `Neue Kontaktanfrage: ${data.subject}`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #333; border-bottom: 2px solid #0066cc; padding-bottom: 10px;">Neue Kontaktanfrage</h2>
                <div style="background-color: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <p style="margin: 10px 0;"><strong>Name:</strong> ${escapeHtml(data.name)}</p>
                  <p style="margin: 10px 0;"><strong>E-Mail:</strong> ${escapeHtml(data.email)}</p>
                  <p style="margin: 10px 0;"><strong>Betreff:</strong> ${escapeHtml(data.subject)}</p>
                </div>
                <div style="margin: 20px 0;">
                  <h3 style="color: #333; margin-top: 0;">Nachricht:</h3>
                  <p style="white-space: pre-wrap; color: #666; line-height: 1.6;">${escapeHtml(data.message)}</p>
                </div>
                <div style="border-top: 1px solid #ddd; padding-top: 15px; margin-top: 30px; font-size: 12px; color: #999;">
                  <p>Diese E-Mail wurde automatisch vom Kontaktformular versendet.</p>
                  <p>Zeitstempel: ${timestamp}</p>
                </div>
              </div>
            `,
          });

          await sendEmail(apiKey, {
            from: FROM_EMAIL,
            to: [data.email],
            subject: "Pro Facility Management - Wir haben Ihre Nachricht erhalten",
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #333;">Vielen Dank für Ihre Kontaktaufnahme</h2>
                <p style="color: #666; line-height: 1.6;">Lieber ${escapeHtml(data.name)},</p>
                <p style="color: #666; line-height: 1.6;">wir haben Ihre Nachricht erhalten und werden uns innerhalb von 24 Stunden bei Ihnen melden.</p>
                <div style="background-color: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0;">
                  <p style="margin: 5px 0; color: #666;"><strong>Ihr Anliegen:</strong> ${escapeHtml(data.subject)}</p>
                  <p style="margin: 5px 0; color: #666;"><strong>Nachricht eingegangen:</strong> ${timestamp}</p>
                </div>
                <p style="color: #666; line-height: 1.6;">
                  Telefon: <a href="tel:+4915252585976" style="color: #0066cc;">+49 1525 2585976</a><br/>
                  E-Mail: <a href="mailto:info@profacilitymanagement.de" style="color: #0066cc;">info@profacilitymanagement.de</a>
                </p>
                <p style="color: #666; line-height: 1.6; margin-top: 30px;">Freundliche Grüße<br/><strong>Pro Facility Management</strong></p>
                <div style="border-top: 1px solid #ddd; padding-top: 15px; margin-top: 30px; font-size: 11px; color: #999;">
                  <p>Pro Facility Management UG (haftungsbeschränkt)<br/>Ostlandstraße 5, 63796 Kahl am Main</p>
                </div>
              </div>
            `,
          }).catch((err) => {
            console.error("Fehler beim Versand der Bestätigungs-E-Mail:", err);
          });

          return json(
            {
              success: true,
              message:
                "Vielen Dank für Ihre Nachricht! Wir haben eine Bestätigungsemail an Ihre Adresse gesendet und werden uns innerhalb von 24 Stunden bei Ihnen melden.",
            },
            200,
          );
        } catch (error) {
          console.error("Fehler beim Verarbeiten der Kontaktanfrage:", error);
          return json(
            {
              error:
                "Die E-Mail konnte nicht versendet werden. Bitte versuchen Sie es später erneut oder kontaktieren Sie uns per Telefon.",
            },
            500,
          );
        }
      },
    },
  },
});
