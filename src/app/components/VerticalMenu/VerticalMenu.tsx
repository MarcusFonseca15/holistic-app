"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";

import LogoutButton from "@/app/components/LogoutButton/LogoutButton";

import styles from "./VerticalMenu.module.scss";

type MenuItemKey = "calendar" | "routine" | "agenda" | "profile";

type VerticalMenuProps = {
  active?: MenuItemKey | null;
  onNavigate?: (key: MenuItemKey) => void;
  compact?: boolean;
  className?: string;
};

function IconCalendar() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect
        x="3"
        y="5"
        width="18"
        height="16"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M16 3v4M8 3v4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconRoutine() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 6v6l4 2"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function IconAgenda() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect
        x="3"
        y="4"
        width="18"
        height="18"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M8 10h8M8 14h8"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconProfile() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 12c2.761 0 5-2.239 5-5s-2.239-5-5-5-5 2.239-5 5 2.239 5 5 5z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M4 21c0-3.866 3.134-7 7-7s7 3.134 7 7"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function LogoHolistic() {
  const brandColor = "#5843FF";

  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Elipses de fundo (Órbitas) */}
      <ellipse cx="50" cy="50" rx="18" ry="42" stroke="white" strokeWidth="3" />
      <ellipse cx="50" cy="50" rx="30" ry="42" stroke="white" strokeWidth="3" />

      {/* Círculo Central */}
      <circle
        cx="50"
        cy="50"
        r="21"
        fill="white"
        stroke={brandColor}
        strokeWidth="3.5"
      />

      {/* Brilho (Sparkle) - Movido para cima (Y de 18 para 15) e aumentado */}
      <path
        d="M78 8C78 18 84 24 94 24C84 24 78 30 78 40C78 30 72 24 62 24C72 24 78 18 78 8Z"
        fill="white"
        stroke={brandColor}
        strokeWidth="2.5"
      />
    </svg>
  );
}

export default function VerticalMenu({
  active: activeProp = null,
  onNavigate,
  compact = false,
  className = "",
}: VerticalMenuProps) {
  const pathname = usePathname();

  const items: {
    key: MenuItemKey;
    label: string;
    href: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: "calendar",
      label: "Calendário",
      href: "/calendar",
      icon: <IconCalendar />,
    },
    {
      key: "routine",
      label: "Rotina",
      href: "/routine",
      icon: <IconRoutine />,
    },
    { key: "agenda", label: "Agenda", href: "/agenda", icon: <IconAgenda /> },
    { key: "profile", label: "Perfil", href: "/profile", icon: <IconProfile /> },
  ];

  const activeKey: MenuItemKey | null =
    activeProp ??
    (pathname
      ? (items.find((it) => pathname.startsWith(it.href))?.key ?? null)
      : null);

  return (
    <aside
      className={`${styles.container} ${compact ? styles.compact : ""} ${className}`}
      role="navigation"
      aria-label="Menu principal"
    >
      <div className={styles.top}>
        <div className={styles.logoRow}>
          <div className={styles.logoMark} aria-hidden>
            <LogoHolistic />
          </div>
          <div className={styles.logoText}>
            <span className={styles.appName}>Holistic</span>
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
                className={`${styles.item} ${isActive ? styles.active : ""}`}
                aria-current={isActive ? "page" : undefined}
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

      <div className={styles.bottom}>
        <LogoutButton />
      </div>
    </aside>
  );
}
