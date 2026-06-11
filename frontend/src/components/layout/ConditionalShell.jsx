'use client';
import { usePathname } from 'next/navigation';

/**
 * ConditionalShell
 *
 * Wraps the site Header and Footer so they are hidden on the
 * store-builder editor route (/store/<slug>/edit).
 *
 * Why client component: usePathname() is a client-side hook.
 * Server components (Header, Footer) can be passed as props — React
 * supports this pattern (server-rendered children of client wrappers).
 */
export default function ConditionalShell({ header, footer, children }) {
  const path      = usePathname() ?? '';
  const isEditor  = /\/store\/[^/]+\/edit(\/|$)/.test(path);
  return (
    <>
      {header}
      {children}
      {!isEditor && footer}
    </>
  );
}
