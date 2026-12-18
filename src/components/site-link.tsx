import { Link as RouterLink } from "@tanstack/react-router";
import type { ReactNode } from "react";

interface SiteLinkProps {
  href: string;
  className?: string;
  onClick?: () => void;
  children: ReactNode;
}

/**
 * Small wrapper so the ported pages can keep using `href="/leistungen#glasreinigung"`
 * while navigation still goes through the TanStack router.
 */
export function Link({ href, className, onClick, children }: SiteLinkProps) {
  const [pathname, hash] = href.split("#");
  const to = (pathname || "/") as "/";

  if (hash) {
    return (
      <RouterLink to={to} hash={hash} className={className} onClick={onClick}>
        {children}
      </RouterLink>
    );
  }

  return (
    <RouterLink to={to} className={className} onClick={onClick}>
      {children}
    </RouterLink>
  );
}
