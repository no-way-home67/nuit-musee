"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * The home page is the 3D museum itself, full screen like an app: no site header or footer there.
 * Every other page (lesson, Table, frise, settings) keeps the usual site chrome.
 */
export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return <>{children}</>;
}
