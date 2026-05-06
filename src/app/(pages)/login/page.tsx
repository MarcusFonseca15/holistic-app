"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";

import Header from "@/app/components/Header/Header";
import { estaOffline } from "@/lib/modo-offline";

import styles from "./login.module.scss";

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
        // Se não estiver offline, fazer pull inicial dos dados
        if (!estaOffline()) {
          try {
            await fetch("/api/sync/pull", { method: "POST" });
          } catch (pullErr) {
            console.error("Erro ao fazer pull inicial:", pullErr);
            // Não bloquear o login por erro no pull
          }
        }
        router.push("/agenda");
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

      <main className={styles.main}>
        <div
          role="region"
          aria-labelledby="holismo-login-title"
          className={styles.card}
        >
          <header className={styles.header}>
            <div aria-hidden className={styles.logo}>
              H
            </div>

            <div>
              <h1 id="holismo-login-title" className={styles.title}>
                Entrar — Holistic
              </h1>
              <p className={styles.subtitle}>
                Gerencie tarefas, eventos e prioridades.
              </p>
            </div>
          </header>

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.field}>
              <label htmlFor="email" className={styles.label}>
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
                className={styles.input}
              />
            </div>

            <div className={styles.field}>
              <div className={styles.rowBetween}>
                <label htmlFor="password" className={styles.label}>
                  Senha
                </label>
                <Link href="/forgot-password" className={styles.link}>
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
                className={styles.input}
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              aria-busy={isLoading}
              className={`${styles.button} ${
                isLoading ? styles.buttonLoading : ""
              }`}
            >
              {isLoading ? "Entrando..." : "Entrar"}
            </button>

            <div className={styles.footer}>
              <span>Não tem conta?</span>
              <Link href="/signup" className={styles.link}>
                Criar conta
              </Link>
            </div>

            {error && (
              <div role="alert" className={styles.error}>
                {error}
              </div>
            )}
          </form>
        </div>
      </main>
    </>
  );
}
