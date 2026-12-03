'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ThemeToggle from './ThemeToggle';

/**
 * Navigation links for the application header.
 * @type {readonly { href: string, label: string }[]}
 */
const NAV_ITEMS = [
  { href: '/', label: 'Calculator' },
  { href: '/tutorial', label: 'Tutorial' },
  { href: '/examples', label: 'Examples' },
];

/**
 * Global application header with logo/title, primary navigation, and theme toggle.
 * @returns {import('react').JSX.Element}
 */
export default function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-surface/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent font-mono text-sm font-bold text-white dark:text-slate-950">
            f&prime;(x)
          </div>
          <div className="flex flex-col">
            <span className="text-base font-semibold tracking-tight text-primary group-hover:text-accent transition-colors">
              Numerical Differentiation Calculator
            </span>
            <span className="text-xs text-muted">
              Team DHCP Next &middot; University Lab
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-3 sm:gap-6">
          <nav aria-label="Main navigation" className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-accent/15 text-accent'
                      : 'text-secondary hover:bg-elevated hover:text-primary'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
