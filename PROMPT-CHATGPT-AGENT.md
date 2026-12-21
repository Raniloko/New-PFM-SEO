Du hilfst mir, meine Website www.profacilitymanagement.de von Lovable auf Vercel umzuziehen. Die Seite selbst ist bereits fertig auf Vercel online. Es fehlen nur noch zwei Schritte im Browser: die DNS-Einträge bei All-Inkl (KAS) und ein E-Mail-Schlüssel bei Vercel.

WICHTIGE REGELN
- Frag mich NIE nach Passwörtern, Schlüsseln oder 2FA-Codes im Chat. Wenn ein Login nötig ist, halte an und sag mir, dass ich den Browser übernehmen und mich selbst einloggen soll. Danach machst du weiter.
- Lösche oder ändere KEINE E-Mail-Einträge: MX-Einträge, SPF (v=spf1 …), DKIM (z. B. resend._domainkey), DMARC (_dmarc) und den TXT-Eintrag "resend-domain-verification=…" bleiben unverändert. Sonst funktionieren meine E-Mails nicht mehr.
- Mach vor jeder Änderung einen Screenshot der aktuellen DNS-Liste, damit wir alles zurücksetzen könnten.
- Bevor du etwas speicherst, zeig mir kurz, was du ändern willst, und warte auf mein OK.

FAKTEN
- Domain: profacilitymanagement.de (Nameserver ns5/ns6.kasserver.com, also DNS bei All-Inkl)
- Vercel-Account: raniloko, Team "raniloko's projects", Projekt "pro-facility-management"
- Vercel-Projekt: https://vercel.com/ranilokos-projects/pro-facility-management
- Die Seite läuft bereits hier: https://pro-facility-management-mocha.vercel.app
- Aktuell zeigen @ und www noch auf Lovable (IP 185.158.133.1).

SCHRITT 1 – DNS bei All-Inkl
1. Öffne https://kas.all-inkl.com/ und lass mich einloggen.
2. Gehe zu "Domain" → bei profacilitymanagement.de auf "DNS-Einstellungen" (Symbol/Link "DNS").
3. Stelle diese Einträge ein:

   a) Hauptdomain (Name leer bzw. @):
      Typ A, Wert 216.198.79.1
      → ersetzt den bisherigen A-Eintrag 185.158.133.1 (diesen alten Wert entfernen bzw. überschreiben).
      Falls ein AAAA-Eintrag für @ existiert, der auf Lovable zeigt, entfernen.

   b) www:
      Typ CNAME, Wert eec823055972cff3.vercel-dns-017.com.
      → ersetzt den bisherigen A-Eintrag von www (185.158.133.1). Falls es für www einen A-Eintrag gibt, muss dieser weg, weil ein CNAME nicht neben anderen Einträgen stehen darf.

   c) Zwei neue TXT-Einträge, beide mit Name _vercel:
      vc-domain-verify=www.profacilitymanagement.de,0f99e1c585b7e12d7e1f
      vc-domain-verify=profacilitymanagement.de,86d4ca00673fc5329515
      Es gibt dort schon zwei ältere _vercel-TXT-Einträge (mit 21e083e3106172b9e872 und c30bdc5aa5aae7882130). Die gehören zu einem alten Projekt und dürfen gelöscht werden; wenn du unsicher bist, lass sie stehen und füge die neuen nur hinzu.

4. Speichern und einen Screenshot der fertigen DNS-Liste machen.

SCHRITT 2 – E-Mail-Schlüssel bei Vercel (für das Kontaktformular)
1. Öffne https://vercel.com/ranilokos-projects/pro-facility-management/settings/environment-variables und lass mich einloggen, falls nötig.
2. Neue Variable anlegen:
   Name: RESEND_API_KEY
   Wert: trage ICH selbst ein (Browser übernehmen). Den Schlüssel finde ich unter https://resend.com/api-keys.
   Environments: Production und Preview.
3. Speichern. Danach unter "Deployments" beim obersten Production-Deployment auf "…" → "Redeploy" klicken, damit der Schlüssel aktiv wird.

SCHRITT 3 – Prüfen (nach 10–60 Minuten)
1. Vercel-Projekt → Settings → Domains: www.profacilitymanagement.de und profacilitymanagement.de sollen "Valid Configuration" zeigen. Falls nicht, dort auf "Refresh" klicken und mir den genauen Hinweistext zeigen.
2. https://www.profacilitymanagement.de öffnen: Die Seite soll laden, mit Schloss-Symbol (HTTPS), Telefonnummer +49 1525 2585976.
3. https://profacilitymanagement.de soll auf https://www.profacilitymanagement.de weiterleiten.
4. Auf /kontakt das Formular mit einer Testnachricht abschicken. Es soll "erfolgreich gesendet" erscheinen und eine E-Mail an info@profacilitymanagement.de ankommen.

Erst wenn alles grün ist: Sag mir Bescheid, dann schalte ich die Seite bei Lovable ab (nicht vorher!).

Gib mir am Ende eine kurze Liste: was du geändert hast (alt → neu) und was ggf. noch offen ist.
