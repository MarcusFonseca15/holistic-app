"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";

import Header from "@/app/components/Header";

export default function SignupPage() {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const nameRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    nameRef.current?.focus();
    // prefetch home to speed up transition
    void router.prefetch("/");
  }, [router]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const form = new FormData(e.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirmPassword") ?? "");

    if (!name || !email || !password || !confirm) {
      setError("Preencha todos os campos.");
      return;
    }

    if (password.length < 6) {
      setError("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    if (password !== confirm) {
      setError("As senhas não coincidem.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/sign-up/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      if (res.ok) {
        // on success, redirect to home or onboarding
        router.push("/profile");
      } else {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? "Falha ao criar conta.");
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
          minHeight: "calc(100vh - 90px)", // compensates header height
          display: "grid",
          placeItems: "center",
          background: "linear-gradient(180deg,#f6fbff,#ffffff)",
        }}
      >
        <div
          role="region"
          aria-labelledby="holismo-signup-title"
          style={{
            width: 520,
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
                width: 52,
                height: 52,
                borderRadius: 10,
                background: "linear-gradient(135deg,#6c8ef5,#8bd0ff)",
                display: "grid",
                placeItems: "center",
                color: "#fff",
                fontWeight: 700,
                fontSize: 20,
              }}
            >
              H
            </div>
            <div>
              <h1 id="holismo-signup-title" style={{ margin: 0, fontSize: 20 }}>
                Criar conta — Holistik
              </h1>
              <p style={{ margin: 0, color: "#667085", fontSize: 13 }}>
                Comece a gerenciar tarefas, eventos e prioridades.
              </p>
            </div>
          </header>

          <form
            onSubmit={handleSubmit}
            style={{ display: "grid", gap: 12, marginTop: 16 }}
          >
            <div style={{ display: "grid", gap: 6 }}>
              <label htmlFor="name" style={{ fontSize: 13, color: "#344054" }}>
                Nome
              </label>
              <input
                id="name"
                name="name"
                type="text"
                ref={nameRef}
                placeholder="Seu nome completo"
                required
                autoComplete="name"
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
              <label htmlFor="email" style={{ fontSize: 13, color: "#344054" }}>
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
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
              <label
                htmlFor="password"
                style={{ fontSize: 13, color: "#344054" }}
              >
                Senha
              </label>
              <input
                id="password"
                name="password"
                type="password"
                placeholder="Mínimo 6 caracteres"
                required
                autoComplete="new-password"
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
              <label
                htmlFor="confirmPassword"
                style={{ fontSize: 13, color: "#344054" }}
              >
                Confirmar senha
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                placeholder="Repita a senha"
                required
                autoComplete="new-password"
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
              {isLoading ? "Criando..." : "Criar conta"}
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
              <span>Já tem conta?</span>
              <Link
                href="/login"
                style={{ color: "#2563eb", textDecoration: "none" }}
              >
                Entrar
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
