'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';

interface TabConfig {
  href: string;
  label: string;
  active: boolean;
}

const TABS: TabConfig[] = [
  { href: '/transactions', label: 'Transactions', active: true },
  { href: '/summary', label: 'Summary', active: false },
  { href: '/upload', label: 'Upload', active: false },
  { href: '/accounts', label: 'Accounts', active: false },
];

export function Header() {
  const pathname = usePathname();

  return (
    <header className="bg-[var(--color-surface)] border-b border-[var(--color-border)]">
      {/* Top bar with logo */}
      <div className="px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-hover)] flex items-center justify-center">
              <svg
                className="w-5 h-5 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                />
              </svg>
            </div>
            <span className="text-xl font-semibold text-[var(--color-text)]">
              Expense Tracker
            </span>
          </Link>
        </div>
      </div>

      {/* Tab navigation */}
      <nav className="px-4 sm:px-6 lg:px-8">
        <div className="flex gap-1 -mb-px overflow-x-auto">
          {TABS.map((tab) => {
            const isActive = pathname.startsWith(tab.href);
            const isDisabled = !tab.active;

            if (isDisabled) {
              return (
                <button
                  key={tab.href}
                  disabled
                  className="tab"
                  title="Coming soon"
                >
                  {tab.label}
                </button>
              );
            }

            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`tab ${isActive ? 'active' : ''}`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}



