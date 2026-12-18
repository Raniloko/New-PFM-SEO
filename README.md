# Pro Facility Management – Website

Website von Pro Facility Management (www.profacilitymanagement.de).
Ursprünglich mit Lovable gebaut (TanStack Start + Vite + Tailwind CSS), gehostet auf **Vercel**.

## Entwicklung

```bash
npm install
npm run dev        # lokaler Entwicklungsserver
npm run build      # Produktions-Build (auf Vercel automatisch im Vercel-Format)
```

## Umgebungsvariablen (Vercel → Project → Settings → Environment Variables)

| Variable | Zweck |
|---|---|
| `RESEND_API_KEY` | Versand der Kontaktformular-Mails über Resend (Pflicht) |
| `HCAPTCHA_SECRET_KEY` | optional: serverseitige hCaptcha-Prüfung |
| `VITE_HCAPTCHA_SITE_KEY` | optional: hCaptcha-Widget im Formular |

## Deployment

Jeder Push auf den Produktions-Branch wird von Vercel automatisch gebaut und veröffentlicht.
