import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import styles from "./ProfilePage.module.scss";

export default async function ProfilePage() {
  const sessao = await auth.api.getSession({ headers: await headers() });

  if (!sessao) {
    return redirect("/login");
  }

  const { name, email } = sessao.user;

  return (
    <main className={styles.main}>
      <div className={styles.card}>
        <h1 className={styles.title}>Perfil do usuário</h1>

        <p className={styles.text}>
          <strong>Nome:</strong> {name ?? "Sem nome cadastrado"}
        </p>

        <p className={styles.textSpacing}>
          <strong>Email:</strong> {email}
        </p>

        <p className={styles.welcome}>
          Bem vindo, {name ?? "usuário"}! Login confirmado com sessão ativa.
        </p>
      </div>
    </main>
  );
}