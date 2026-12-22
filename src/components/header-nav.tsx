"use client";

import { Link, usePathname } from "@/i18n/navigation";

/** Main nav with the current section underlined (aria-current). */
export function HeaderNav({
  label,
  items,
}: {
  label: string;
  items: { href: string; label: string }[];
}) {
  const pathname = usePathname();
  const current = (href: string) =>
    href === "/" ? pathname === "/" || pathname.startsWith("/p/") : pathname.startsWith(href);
  return (
    <nav aria-label={label} className="hidden gap-7 font-medium tracking-[0.015em] lg:flex">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          data-tour={i.href === "/skills" ? "skills" : undefined}
          aria-current={current(i.href) ? "page" : undefined}
          className="border-b-2 border-transparent py-1.5 whitespace-nowrap aria-[current=page]:border-[var(--color-ink)]"
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
