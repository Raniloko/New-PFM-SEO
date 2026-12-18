import { useEffect, useRef, useState } from "react"

declare global {
  interface Window {
    hcaptcha?: {
      render: (
        el: HTMLElement,
        opts: { sitekey: string; callback: (token: string) => void; "expired-callback"?: () => void; theme?: string },
      ) => string
      reset: (id?: string) => void
    }
  }
}

export const HCAPTCHA_SITE_KEY: string | undefined =
  (import.meta.env["VITE_HCAPTCHA_SITE_KEY"] as string | undefined) || undefined

interface HCaptchaProps {
  onVerify: (token: string) => void
}

/**
 * Renders the hCaptcha widget when a site key is configured.
 * Without a site key nothing is rendered (the server then relies on
 * honeypot / timing / rate-limit based spam protection).
 */
export function HCaptcha({ onVerify }: HCaptchaProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<string | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!HCAPTCHA_SITE_KEY) return

    const SCRIPT_ID = "hcaptcha-api"
    if (window.hcaptcha) {
      setReady(true)
    } else if (!document.getElementById(SCRIPT_ID)) {
      const script = document.createElement("script")
      script.id = SCRIPT_ID
      script.src = "https://js.hcaptcha.com/1/api.js?render=explicit"
      script.async = true
      script.defer = true
      script.onload = () => setReady(true)
      document.head.appendChild(script)
    } else {
      const interval = window.setInterval(() => {
        if (window.hcaptcha) {
          setReady(true)
          window.clearInterval(interval)
        }
      }, 200)
      return () => window.clearInterval(interval)
    }
    return
  }, [])

  useEffect(() => {
    if (!ready || !HCAPTCHA_SITE_KEY) return
    if (!containerRef.current || widgetIdRef.current) return
    widgetIdRef.current = window.hcaptcha!.render(containerRef.current, {
      sitekey: HCAPTCHA_SITE_KEY,
      callback: (token: string) => onVerify(token),
      "expired-callback": () => onVerify(""),
    })
  }, [ready, onVerify])

  if (!HCAPTCHA_SITE_KEY) return null

  return <div ref={containerRef} className="min-h-[78px]" />
}
