# Umzug auf All-Inkl – Anleitung

Die Website ist fertig für das Hosting bei **All-Inkl** vorbereitet:

- Sie wird zu reinen HTML/CSS/JS-Dateien gebaut (Ordner `out/`). Auf dem Server ist **kein Node.js nötig**.
- Das Kontaktformular läuft über **PHP** (`/api/contact.php`) und verschickt die Mails über den All-Inkl-Mailserver. Resend wird nicht mehr gebraucht.
- Die `.htaccess` sorgt für HTTPS, `www`, saubere URLs (`/kontakt` statt `/kontakt.html`), die 404-Seite, Sicherheits-Header und Caching.

---

## 1. Vorbereitung im All-Inkl KAS (einmalig)

1. **Domain** `profacilitymanagement.de` im KAS anlegen bzw. zu All-Inkl umziehen (KK-Antrag/Auth-Code beim alten Anbieter anfordern).
   Wenn die Domain bei einem anderen Anbieter bleibt: dort den **A-Record** (und `www`) auf die IP Ihres All-Inkl-Servers zeigen lassen.
2. **Domain → Zielverzeichnis** setzen, z. B. `/profacilitymanagement.de/`.
3. **SSL** einschalten: *Domain bearbeiten → SSL-Schutz → Let's Encrypt*. Das gilt für `profacilitymanagement.de` **und** `www.profacilitymanagement.de`.
4. **Postfach / E-Mail-Adresse** `noreply@profacilitymanagement.de` anlegen. Das ist die Absenderadresse des Kontaktformulars. Ohne sie landen Mails eher im Spam.
5. Optional: Die Tippfehler-Domain `profacilitymanagment.de` auf dasselbe Verzeichnis legen. Sie wird automatisch weitergeleitet.
6. **PHP-Version**: Version 8.x im KAS auswählen (*Tools → PHP-Version*).

## 2. Website bauen

**Variante A – automatisch über GitHub (empfohlen)**

Bei jedem Push auf `main` baut GitHub die Seite (*Actions → Build & Deploy (All-Inkl)*).

- **Ohne FTP-Zugangsdaten:** Im Actions-Lauf unten das Paket **website-all-inkl** (ZIP) herunterladen und entpacken. Danach weiter mit Schritt 3.
- **Mit automatischem Upload:** Unter *Settings → Secrets and variables → Actions* diese Secrets anlegen:

  | Secret | Beispiel |
  |---|---|
  | `ALLINKL_FTP_SERVER` | `w0123456.kasserver.com` |
  | `ALLINKL_FTP_USER` | FTP-Benutzer aus dem KAS (*FTP → Zusatz-FTP-Benutzer*, am besten nur auf das Website-Verzeichnis beschränkt) |
  | `ALLINKL_FTP_PASSWORD` | Passwort des FTP-Benutzers |
  | `ALLINKL_FTP_DIR` | optional, z. B. `/profacilitymanagement.de/`. Leer lassen, wenn der FTP-Benutzer schon auf das Verzeichnis beschränkt ist |

  Danach lädt jeder Push die Website automatisch hoch.

**Variante B – lokal am eigenen Rechner**

```bash
npm install
npm run build
```

Danach liegt alles im Ordner `out/`.

## 3. Hochladen (nur Variante A ohne Secrets oder Variante B)

Mit FileZilla verbinden. Host, Benutzer und Passwort stehen im KAS unter *FTP*. Als Verbindungsart **FTP über TLS** wählen.

Den **Inhalt** von `out/` in das Zielverzeichnis der Domain hochladen. Den Ordner `out` selbst nicht mit hochladen.

⚠️ Die Datei **`.htaccess`** ist versteckt. In FileZilla: *Server → Anzeigen versteckter Dateien erzwingen*. Sie muss mit hochgeladen werden.

## 4. Testen

- `https://www.profacilitymanagement.de/` öffnen
- `http://profacilitymanagement.de/kontakt` muss auf `https://www.profacilitymanagement.de/kontakt` weiterleiten
- Eine nicht vorhandene Seite (z. B. `/test123`) muss die eigene 404-Seite zeigen
- **Kontaktformular** absenden: Die Mail muss bei den Empfängern ankommen, und der Absender bekommt eine Bestätigung

## Kontaktformular anpassen

Empfänger, Absender usw. stehen oben in `public/api/contact.php`:

```php
$FROM_EMAIL = 'noreply@profacilitymanagement.de';
$RECIPIENTS = ['tidiane.traore@web.de', 'hanibam00@gmail.com'];
$SEND_CONFIRMATION = true;
```

## Nach dem Umzug

- Bei Lovable/Vercel die alte Veröffentlichung bzw. die Custom-Domain entfernen, damit es keine doppelten Inhalte gibt.
- In der Google Search Console prüfen, ob die Sitemap (`/sitemap.xml`) gelesen wird.
