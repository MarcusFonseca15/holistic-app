"use client";

import Image from "next/image";
import React from "react";

import logo_branca from "../../assets/icon_logo_branco.png";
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
          <Image
            src={logo_branca}
            alt="H"
            className={styles.logoImage}
            width={40}
            height={40}
          />
        </div>

        <div>
          <span className={styles.brandTitle}>Holistic</span>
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

            <a href="/signup" className={`${styles.link} ${styles.primary}`}>
              Criar Conta
            </a>
          </>
        ) : null}
      </div>
    </nav>
  );
}
