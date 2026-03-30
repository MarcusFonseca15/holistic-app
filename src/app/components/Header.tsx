"use client";

import React from "react";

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
  const bg = variant === "transparent" ? "rgba(255,255,255,0.6)" : "#ffffff";

  return (
    <nav
      aria-label={ariaLabel}
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "18px 28px",
        borderBottom: "1px solid rgba(15,23,36,0.04)",
        background: bg,
        backdropFilter: "blur(6px)",
      }}
      className={className}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div
          aria-hidden
          style={{
            width: 44,
            height: 44,
            borderRadius: 10,
            display: "grid",
            placeItems: "center",
            background: "linear-gradient(135deg,#66a0ff,#9be2ff)",
            color: "white",
            fontWeight: 800,
            fontSize: 20,
          }}
        >
          H
        </div>

        <div>
          <span style={{ fontWeight: 700, fontSize: 18 }}>Holistik</span>
          <div style={{ fontSize: 12, color: "#6b7280" }}>
            Gerencie tarefas, eventos e prioridades
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        {showHome && (
          <a
            href="/"
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              border: "1px solid rgba(15,23,36,0.06)",
              background: "transparent",
              cursor: "pointer",
              fontSize: 14,
              textDecoration: "none",
              color: "#0f1724",
            }}
          >
            Início
          </a>
        )}

        {showAuth ? (
          <>
            <a
              href="/login"
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid rgba(15,23,36,0.06)",
                background: "transparent",
                cursor: "pointer",
                fontSize: 14,
                textDecoration: "none",
                color: "#0f1724",
              }}
            >
              Entrar
            </a>

            <a
              href="/signup"
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: "none",
                background: "linear-gradient(90deg,#4f8ef7,#6cc1ff)",
                color: "#fff",
                fontWeight: 600,
                cursor: "pointer",
                fontSize: 14,
                textDecoration: "none",
              }}
            >
              Criar Conta
            </a>
          </>
        ) : null}
      </div>
    </nav>
  );
}
