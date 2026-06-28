"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";

import Header from "@/app/components/Header/Header";
import { estaOffline } from "@/lib/modo-offline";

import loginBanner from "@/app/assets/login_banner.png";
import iconLogoRoxo from "@/app/assets/icon_logo_roxo.png";
import styles from "./login.module.scss";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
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
        if (!estaOffline()) {
          try {
            await fetch("/api/sync/pull", { method: "POST" });
          } catch (pullErr) {
            console.error("Erro ao fazer pull inicial:", pullErr);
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

      <main className={styles.page}>
        <div
          role="region"
          aria-labelledby="holismo-login-title"
          className={styles.card}
        >
          {/* Coluna da esquerda: formulário */}
          <div className={styles.leftColumn}>
            <header className={styles.header}>
              <div aria-hidden className={styles.logo}>
                <Image src={iconLogoRoxo} alt="" className={styles.logoImage} />
              </div>
              <div>
                <h1 id="holismo-login-title" className={styles.mainHeading}>
                  Entrar — Holistic
                </h1>
                <p className={styles.subHeading}>
                  Gerencie tarefas, eventos e prioridades.
                </p>
              </div>
            </header>

            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.field}>
                <label htmlFor="email" className={styles.srOnly}>
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  ref={emailRef}
                  placeholder="Email"
                  required
                  autoComplete="email"
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="password" className={styles.srOnly}>
                  Senha
                </label>
                <div className={styles.passwordWrapper}>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Senha"
                    required
                    autoComplete="current-password"
                    className={styles.input}
                  />
                  <button
                    type="button"
                    className={styles.showPassword}
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <Link href="/forgot-password" className={styles.forgotPassword}>
                Esqueci a senha
              </Link>

              {error && (
                <div role="alert" className={styles.error}>
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                aria-busy={isLoading}
                className={`${styles.submitButton} ${isLoading ? styles.buttonLoading : ""
                  }`}
              >
                {isLoading ? "Entrando..." : "Entrar"}
              </button>
            </form>

            <p className={styles.signupFooter}>
              Não tem conta?{" "}
              <Link href="/signup" className={styles.signupLink}>
                Criar conta
              </Link>
            </p>
          </div>

          {/* Coluna da direita: ilustração via imagem */}
          <div className={styles.rightColumn} aria-hidden="true">
            <Image
              src={loginBanner}
              alt=""
              className={styles.bannerImage}
              priority
            />
          </div>
        </div>
      </main>
    </>
  );
}