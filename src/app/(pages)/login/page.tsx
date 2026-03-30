"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";

import Header from "@/app/components/Header";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const emailRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    emailRef.current?.focus();
    void router.prefetch("/");
  }, [router]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    if (!email || !password) {
      setError("Preencha email e senha.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (res.ok) {
        router.push('/profile');
      } else {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? "Falha ao entrar. Verifique suas credenciais.");
      }
    } catch (err) {
      console.error(err);
      setError("Erro de rede. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      <Header showAuth={true} showHome={true} variant="transparent" />
      <main
        style={{
          minHeight: "calc(100vh - 100px)", // compensa o header
          display: "grid",
          placeItems: "center",
          background: "linear-gradient(180deg,#f6fbff,#ffffff)",
        }}
      >
        <div
          role="region"
          aria-labelledby="holismo-login-title"
          style={{
            width: 420,
            maxWidth: "96vw",
            padding: 28,
            borderRadius: 12,
            boxShadow: "0 10px 30px rgba(16,24,40,0.08)",
            background: "#fff",
            border: "1px solid rgba(16,24,40,0.03)",
          }}
        >
          <header
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginBottom: 8,
            }}
          >
            <div
              aria-hidden
              style={{
                width: 48,
                height: 48,
                borderRadius: 10,
                background: "linear-gradient(135deg,#6c8ef5,#8bd0ff)",
                display: "grid",
                placeItems: "center",
                color: "#fff",
                fontWeight: 700,
                fontSize: 18,
              }}
            >
              H
            </div>
            <div>
              <h1 id="holismo-login-title" style={{ margin: 0, fontSize: 20 }}>
                Entrar — Holistik
              </h1>
              <p style={{ margin: 0, color: "#667085", fontSize: 13 }}>
                Gerencie tarefas, eventos e prioridades.
              </p>
            </div>
          </header>

          <form
            onSubmit={handleSubmit}
            style={{ display: "grid", gap: 12, marginTop: 16 }}
          >
            <div style={{ display: "grid", gap: 6 }}>
              <label htmlFor="email" style={{ fontSize: 13, color: "#344054" }}>
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                ref={emailRef}
                placeholder="seu@exemplo.com"
                required
                autoComplete="email"
                style={{
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #e6e9ee",
                  outline: "none",
                  fontSize: 14,
                }}
              />
            </div>

            <div style={{ display: "grid", gap: 6 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <label
                  htmlFor="password"
                  style={{ fontSize: 13, color: "#344054" }}
                >
                  Senha
                </label>
                <Link
                  href="/forgot-password"
                  style={{
                    fontSize: 13,
                    color: "#2563eb",
                    textDecoration: "none",
                  }}
                >
                  Esqueci a senha
                </Link>
              </div>
              <input
                id="password"
                name="password"
                type="password"
                placeholder="••••••••"
                required
                autoComplete="current-password"
                style={{
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #e6e9ee",
                  outline: "none",
                  fontSize: 14,
                }}
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              aria-busy={isLoading}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: "10px 12px",
                borderRadius: 8,
                border: "none",
                background: isLoading
                  ? "linear-gradient(90deg,#aabffb,#cfeeff)"
                  : "linear-gradient(90deg,#4f8ef7,#6cc1ff)",
                color: "#fff",
                fontWeight: 600,
                cursor: isLoading ? "wait" : "pointer",
                fontSize: 15,
              }}
            >
              {isLoading ? "Entrando..." : "Entrar"}
            </button>

            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: 8,
                fontSize: 13,
                color: "#667085",
              }}
            >
              <span>Não tem conta?</span>
              <Link
                href="/signup"
                style={{ color: "#2563eb", textDecoration: "none" }}
              >
                Criar conta
              </Link>
            </div>

            {error && (
              <div
                role="alert"
                style={{
                  color: "#b42318",
                  background: "rgba(196, 45, 45, 0.06)",
                  padding: 10,
                  borderRadius: 8,
                  fontSize: 13,
                }}
              >
                {error}
              </div>
            )}
          </form>
        </div>
      </main>
    </>
  );
}
