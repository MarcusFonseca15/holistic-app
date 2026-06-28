"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";

import Header from "@/app/components/Header/Header";

import iconLogoRoxo from "@/app/assets/icon_logo_roxo.png";
import loginBanner from "@/app/assets/login_banner.png";
import styles from "./signup.module.scss";

export default function SignupPage() {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const nameRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    nameRef.current?.focus();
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

      <main className={styles.page}>
        <div
          role="region"
          aria-labelledby="holismo-signup-title"
          className={styles.card}
        >
          {/* Coluna da esquerda: formulário */}
          <div className={styles.leftColumn}>
            <header className={styles.header}>
              <div aria-hidden className={styles.logo}>
                <Image src={iconLogoRoxo} alt="" className={styles.logoImage} />
              </div>
              <div>
                <h1 id="holismo-signup-title" className={styles.mainHeading}>
                  Criar conta — Holistic
                </h1>
                <p className={styles.subHeading}>
                  Comece a gerenciar tarefas, eventos e prioridades.
                </p>
              </div>
            </header>

            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.field}>
                <label htmlFor="name" className={styles.srOnly}>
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
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="email" className={styles.srOnly}>
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="seu@exemplo.com"
                  required
                  autoComplete="email"
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="password" className={styles.srOnly}>
                  Senha
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="Mínimo 6 caracteres"
                  required
                  autoComplete="new-password"
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="confirmPassword" className={styles.srOnly}>
                  Confirmar senha
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  placeholder="Repita a senha"
                  required
                  autoComplete="new-password"
                  className={styles.input}
                />
              </div>

              {error && (
                <div role="alert" className={styles.error}>
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                aria-busy={isLoading}
                className={`${styles.submitButton} ${
                  isLoading ? styles.buttonLoading : ""
                }`}
              >
                {isLoading ? "Criando..." : "Criar conta"}
              </button>
            </form>

            <p className={styles.signupFooter}>
              Já tem conta?{" "}
              <Link href="/login" className={styles.signupLink}>
                Entrar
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
