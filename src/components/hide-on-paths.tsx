"use client";

import { usePathname } from "next/navigation";

export function HideOnPaths({
  prefixes,
  children,
}: {
  prefixes: string[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const shouldHide = prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (shouldHide) {
    return null;
  }

  return <>{children}</>;
}
