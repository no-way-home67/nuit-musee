'use client';
// Site-wide header: brand, main navigation (current page highlighted), a collapsible menu on small screens.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

const LINKS: { href: string; label: string; native?: boolean }[] = [
  // The 3D world is a static page outside the React app: a plain link loads it fully.
  { href: '/monde', label: 'Musée en 3D', native: true },
  { href: '/salles', label: 'Salles' },
  { href: '/timeline', label: 'Frise' },
  { href: '/tours', label: 'Visites guidées' },
  { href: '/proposer', label: 'Proposer une réussite' },
  { href: '/defis', label: 'Les défis' },
  { href: '/ia', label: 'Demandez à votre IA' },
];

function isCurrent(pathname: string, href: string) {
  if (href === '/salles' && pathname.startsWith('/rooms/')) return true;
  return pathname === href || pathname.startsWith(href + '/');
}

// The current path is request data: under cacheComponents it must be read inside <Suspense>.
// The fallback is the same header with no link highlighted, so the shell is complete before it resolves.
export default function SiteHeader() {
  return (
    <Suspense fallback={<HeaderView pathname={null} />}>
      <CurrentHeader />
    </Suspense>
  );
}

function CurrentHeader() {
  return <HeaderView pathname={usePathname()} />;
}

function HeaderView({ pathname }: { pathname: string | null }) {
  const [open, setOpen] = useState(false);

  // Close the mobile menu after navigating.
  useEffect(() => setOpen(false), [pathname]);

  const linkClass = (current: boolean) =>
    `block rounded-full px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7a45] ${
      current ? 'bg-[#ff7a45] text-[#1d1a2f]' : 'text-[#fff8ee]/85 hover:bg-white/10 hover:text-[#fff8ee]'
    }`;

  return (
    <header className="bg-[#1d1a2f] text-[#fff8ee]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link
          href="/salles"
          className="mr-auto flex items-center gap-2.5 rounded-lg font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ff7a45]"
        >
          <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-[#ff7a45] text-sm font-bold text-[#1d1a2f]">
            M
          </span>
          <span className="leading-tight">
            Musée des réussites
            <span className="block text-xs font-normal text-[#fff8ee]/60">de l’Humanité</span>
          </span>
        </Link>

        <button
          type="button"
          className="rounded-full border border-white/20 px-3.5 py-2 text-sm font-medium md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7a45]"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? 'Fermer' : 'Menu'}
        </button>

        <nav
          id="site-nav"
          aria-label="Navigation principale"
          className={`${open ? 'block' : 'hidden'} w-full md:block md:w-auto`}
        >
          <ul className="flex flex-col gap-1 pb-2 md:flex-row md:flex-wrap md:items-center md:pb-0">
            {LINKS.map(({ href, label, native }) => {
              const current = pathname !== null && isCurrent(pathname, href);
              return (
                <li key={href}>
                  {native ? (
                    <a href={href} className={linkClass(current)}>{label}</a>
                  ) : (
                    <Link href={href} className={linkClass(current)} aria-current={current ? 'page' : undefined}>
                      {label}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
