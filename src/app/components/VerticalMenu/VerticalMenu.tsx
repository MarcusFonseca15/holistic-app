'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './VerticalMenu.module.scss';

type MenuItemKey = 'calendar' | 'routine' | 'agenda';

type VerticalMenuProps = {
  active?: MenuItemKey | null;
  onNavigate?: (key: MenuItemKey) => void;
  compact?: boolean;
  className?: string;
};

function IconCalendar() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M16 3v4M8 3v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconRoutine() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 6v6l4 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function IconAgenda() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 10h8M8 14h8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export default function VerticalMenu({ active: activeProp = null, onNavigate, compact = false, className = '' }: VerticalMenuProps) {
  const pathname = usePathname();

  const items: { key: MenuItemKey; label: string; href: string; icon: React.ReactNode }[] = [
    { key: 'calendar', label: 'Calendário', href: '/calendar', icon: <IconCalendar /> },
    { key: 'routine', label: 'Rotina', href: '/routine', icon: <IconRoutine /> },
    { key: 'agenda', label: 'Agenda', href: '/agenda', icon: <IconAgenda /> },
  ];

  const activeKey: MenuItemKey | null =
    activeProp ??
    (pathname ? (items.find((it) => pathname.startsWith(it.href))?.key ?? null) : null);

  return (
    <aside className={`${styles.container} ${compact ? styles.compact : ''} ${className}`} role="navigation" aria-label="Menu principal">
      <div className={styles.top}>
        <div className={styles.logoRow}>
          <div className={styles.logoMark} aria-hidden>
            H
          </div>
          <div className={styles.logoText}>
            <span className={styles.appName}>Holistik</span>
            <span className={styles.tagline}>Organize tarefas e eventos</span>
          </div>
        </div>

        <nav className={styles.menu} aria-label="Seções">
          {items.map((it) => {
            const isActive = activeKey === it.key;
            const handleClick = (e: React.MouseEvent) => {
              if (onNavigate) {
                e.preventDefault();
                onNavigate(it.key);
              }
            };

            return (
              <Link
                key={it.key}
                href={it.href}
                onClick={handleClick}
                className={`${styles.item} ${isActive ? styles.active : ''}`}
                aria-current={isActive ? 'page' : undefined}
              >
                <div className={styles.icon} aria-hidden>
                  {it.icon}
                </div>
                <span className={styles.label}>{it.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* optional bottom area (keeps bottom aligned if you want actions like logout) */}
      <div className={styles.bottom}>
        {/* placeholder — você pode adicionar itens fixos aqui */}
      </div>
    </aside>
  );
}