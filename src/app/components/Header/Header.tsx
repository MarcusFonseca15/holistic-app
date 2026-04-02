"use client";

import React from "react";
import styles from "./header.module.scss";

type HeaderProps = {
  showAuth?: boolean; // quando true, exibe Entrar / Criar Conta
  showHome?: boolean; // quando true, exibe botão "Início"
  variant?: "transparent" | "solid"; // variação visual simples
  className?: string;
  "aria-label"?: string;
};

export default function Header({
  showAuth = true,
  showHome = true,
  variant = "transparent",
  className = "",
  "aria-label": ariaLabel = "Main navigation",
}: HeaderProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className={`${styles.nav} ${styles[variant]} ${className}`}
    >
      <div className={styles.left}>
        <div aria-hidden className={styles.logo}>
          H
        </div>

        <div>
          <span className={styles.brandTitle}>Holistik</span>
          <div className={styles.subtitle}>
            Gerencie tarefas, eventos e prioridades
          </div>
        </div>
      </div>

      <div className={styles.right}>
        {showHome && (
          <a href="/" className={styles.link}>
            Início
          </a>
        )}

        {showAuth ? (
          <>
            <a href="/login" className={styles.link}>
              Entrar
            </a>

            <a
              href="/signup"
              className={`${styles.link} ${styles.primary}`}
            >
              Criar Conta
            </a>
          </>
        ) : null}
      </div>
    </nav>
  );
}