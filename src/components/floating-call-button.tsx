import { Phone } from "lucide-react";

export function FloatingCallButton() {
  return (
    <a
      href="tel:+4915252585976"
      aria-label="Jetzt anrufen: +49 1525 2585976"
      className="fixed bottom-5 right-5 z-40 flex items-center gap-3 rounded-full bg-primary px-5 py-4 text-primary-foreground shadow-lg shadow-primary/30 transition-transform hover:scale-105 hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-primary/40" />
      <Phone className="h-6 w-6" />
      <span className="hidden text-sm font-semibold sm:inline">Jetzt anrufen</span>
    </a>
  );
}
