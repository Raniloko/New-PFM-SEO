import type React from "react";

import { useCallback, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { CheckCircle, AlertCircle, Send, Loader2, ShieldCheck } from "lucide-react"
import { HCaptcha, HCAPTCHA_SITE_KEY } from "@/components/hcaptcha"

interface FormData {
  name: string
  email: string
  subject: string
  message: string
}

interface FormErrors {
  name?: string | undefined
  email?: string | undefined
  subject?: string | undefined
  message?: string | undefined
  captcha?: string | undefined
}

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function validateForm(data: FormData): FormErrors {
  const errors: FormErrors = {}

  if (!data.name.trim() || data.name.trim().length < 2) {
    errors.name = "Bitte geben Sie Ihren Namen ein (mind. 2 Zeichen)."
  }
  if (!data.email.trim() || !validateEmail(data.email)) {
    errors.email = "Bitte geben Sie eine gültige E-Mail-Adresse ein."
  }
  if (!data.subject.trim() || data.subject.trim().length < 3) {
    errors.subject = "Bitte geben Sie einen Betreff ein (mind. 3 Zeichen)."
  }
  if (!data.message.trim() || data.message.trim().length < 10) {
    errors.message = "Bitte geben Sie eine Nachricht ein (mind. 10 Zeichen)."
  }

  return errors
}

const fieldBase =
  "w-full px-4 py-3 rounded-lg border-2 bg-background text-foreground placeholder:text-muted-foreground shadow-sm transition-colors focus:outline-none focus:ring-4 focus:ring-primary/20"
const fieldOk = "border-input hover:border-primary/60 focus:border-primary"
const fieldError = "border-red-500 focus:border-red-500 focus:ring-red-200"

export function ContactForm() {
  const [formData, setFormData] = useState<FormData>({
    name: "",
    email: "",
    subject: "",
    message: "",
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle")
  const [responseMessage, setResponseMessage] = useState("")
  const [captchaToken, setCaptchaToken] = useState("")
  const [honeypot, setHoneypot] = useState("")
  const startedAtRef = useRef<number>(Date.now())

  const handleVerify = useCallback((token: string) => {
    setCaptchaToken(token)
    setErrors((prev) => ({ ...prev, captcha: undefined }))
  }, [])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const validationErrors = validateForm(formData)
    if (HCAPTCHA_SITE_KEY && !captchaToken) {
      validationErrors.captcha = "Bitte bestätigen Sie, dass Sie kein Roboter sind."
    }
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setStatus("loading")
    setErrors({})

    try {
      const response = await fetch("/api/public/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          captchaToken,
          website: honeypot,
          elapsedMs: Date.now() - startedAtRef.current,
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setStatus("success")
        setResponseMessage(data.message)
        setFormData({ name: "", email: "", subject: "", message: "" })
        setCaptchaToken("")
      } else {
        setStatus("error")
        setResponseMessage(data.error || "Ein unbekannter Fehler ist aufgetreten.")
      }
    } catch {
      setStatus("error")
      setResponseMessage(
        "Es ist ein Verbindungsfehler aufgetreten. Bitte überprüfen Sie Ihre Internetverbindung."
      )
    }
  }

  if (status === "success") {
    return (
      <div className="bg-card border-2 border-green-300 rounded-2xl shadow-lg p-8 text-center">
        <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-green-800 mb-2">Nachricht gesendet!</h3>
        <p className="text-green-700 mb-6">{responseMessage}</p>
        <Button
          variant="outline"
          onClick={() => {
            startedAtRef.current = Date.now()
            setStatus("idle")
          }}
          className="border-green-600 text-green-700 hover:bg-green-50"
        >
          Weitere Nachricht senden
        </Button>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-6 bg-card border-2 border-border rounded-2xl shadow-xl p-6 md:p-8"
    >
      {/* Global error message */}
      {status === "error" && (
        <div className="flex items-start gap-3 bg-red-50 border-2 border-red-200 rounded-lg p-4">
          <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-red-700 text-sm">{responseMessage}</p>
        </div>
      )}

      {/* Honeypot – für Menschen unsichtbar */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Name */}
        <div className="space-y-1.5">
          <label htmlFor="name" className="block text-sm font-semibold text-foreground">
            Name <span className="text-red-500">*</span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            maxLength={100}
            value={formData.name}
            onChange={handleChange}
            placeholder="Max Mustermann"
            className={`${fieldBase} ${errors.name ? fieldError : fieldOk}`}
          />
          {errors.name && (
            <p className="text-red-600 text-xs flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5" />
              {errors.name}
            </p>
          )}
        </div>

        {/* Email */}
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-semibold text-foreground">
            E-Mail <span className="text-red-500">*</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={200}
            value={formData.email}
            onChange={handleChange}
            placeholder="max@beispiel.de"
            className={`${fieldBase} ${errors.email ? fieldError : fieldOk}`}
          />
          {errors.email && (
            <p className="text-red-600 text-xs flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5" />
              {errors.email}
            </p>
          )}
        </div>
      </div>

      {/* Subject */}
      <div className="space-y-1.5">
        <label htmlFor="subject" className="block text-sm font-semibold text-foreground">
          Betreff <span className="text-red-500">*</span>
        </label>
        <select
          id="subject"
          name="subject"
          value={formData.subject}
          onChange={handleChange}
          className={`${fieldBase} ${errors.subject ? fieldError : fieldOk}`}
        >
          <option value="">Bitte wählen...</option>
          <option value="Angebot Gebäudereinigung">Angebot Gebäudereinigung</option>
          <option value="Angebot Hausmeisterservice">Angebot Hausmeisterservice</option>
          <option value="Angebot Glasreinigung">Angebot Glasreinigung</option>
          <option value="Angebot Winterdienst">Angebot Winterdienst</option>
          <option value="Angebot Gartenpflege">Angebot Gartenpflege</option>
          <option value="Angebot Entrümpelung">Angebot Entrümpelung</option>
          <option value="Allgemeine Anfrage">Allgemeine Anfrage</option>
          <option value="Sonstiges">Sonstiges</option>
        </select>
        {errors.subject && (
          <p className="text-red-600 text-xs flex items-center gap-1">
            <AlertCircle className="h-3.5 w-3.5" />
            {errors.subject}
          </p>
        )}
      </div>

      {/* Message */}
      <div className="space-y-1.5">
        <label htmlFor="message" className="block text-sm font-semibold text-foreground">
          Nachricht <span className="text-red-500">*</span>
        </label>
        <textarea
          id="message"
          name="message"
          rows={6}
          maxLength={2000}
          value={formData.message}
          onChange={handleChange}
          placeholder="Beschreiben Sie Ihr Anliegen..."
          className={`${fieldBase} resize-none ${errors.message ? fieldError : fieldOk}`}
        />
        <div className="flex justify-between items-start">
          {errors.message ? (
            <p className="text-red-600 text-xs flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5" />
              {errors.message}
            </p>
          ) : (
            <span />
          )}
          <span className="text-xs text-muted-foreground ml-auto">
            {formData.message.length}/2000
          </span>
        </div>
      </div>

      {/* Spam-Schutz */}
      {HCAPTCHA_SITE_KEY ? (
        <div className="space-y-1.5">
          <HCaptcha onVerify={handleVerify} />
          {errors.captcha && (
            <p className="text-red-600 text-xs flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5" />
              {errors.captcha}
            </p>
          )}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" />
          Dieses Formular ist durch einen automatischen Spam-Schutz gesichert.
        </p>
      )}

      {/* DSGVO Hinweis */}
      <p className="text-xs text-muted-foreground">
        Mit dem Absenden stimmen Sie der Verarbeitung Ihrer Daten gemäß unserer{" "}
        <a href="/datenschutz" className="underline hover:text-foreground transition-colors">
          Datenschutzerklärung
        </a>{" "}
        zu (Art. 6 Abs. 1 lit. b DSGVO).
      </p>

      {/* Submit */}
      <Button
        type="submit"
        disabled={status === "loading"}
        className="w-full md:w-auto px-8 py-3 text-base"
      >
        {status === "loading" ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Wird gesendet...
          </>
        ) : (
          <>
            <Send className="h-4 w-4 mr-2" />
            Nachricht senden
          </>
        )}
      </Button>
    </form>
  )
}
