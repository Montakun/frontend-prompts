import type { ReactNode } from "react";

// The real <html> lives in [locale]/layout.tsx so `lang` follows the URL.
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
