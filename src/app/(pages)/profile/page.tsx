import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import VerticalMenu from "@/app/components/VerticalMenu/VerticalMenu";

import styles from "./profile.page.module.scss";
import GraficoRendimento from "@/app/components/GraficoRendimento/GraficoRendimento";

export default async function ProfilePage() {
  const sessao = await auth.api.getSession({ headers: await headers() });

  if (!sessao) {
    redirect("/login");
  }

  const { name, email } = sessao.user;

  return (
    <div className={styles.profileContainer}>
      <aside className={styles.profileMenu}>
        <VerticalMenu />
      </aside>

      <div className={styles.profileContent}>
        <header className={styles.profileHeader}>
          <div>
            <p className={styles.sectionLabel}>Minha conta</p>
            <h1 className={styles.profileTitle}>Perfil do usuário</h1>
          </div>
        </header>

        <main className={styles.profileMain}>
          <section className={styles.profileCard}>
            <div className={styles.userHeader}>
              <div className={styles.avatarPlaceholder} aria-hidden>
                {name ? name.charAt(0).toUpperCase() : "U"}
              </div>
              <div>
                <p className={styles.userName}>{name ?? "Usuário anônimo"}</p>
                <p className={styles.userSubtitle}>Dados básicos do seu perfil</p>
              </div>
            </div>

            <div className={styles.fieldSet}>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Nome</span>
                <span className={styles.fieldValue}>{name ?? "Sem nome cadastrado"}</span>
              </div>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>E-mail</span>
                <span className={styles.fieldValue}>{email}</span>
              </div>
            </div>

            <p className={styles.helpText}>
              Estes são os dados seguros que podemos exibir no momento. Assim que tivermos mais informações
              no backend, esta página poderá crescer incluindo configurações e indicadores de rendimento.
            </p>
          </section>

          <section className={styles.futureSection}>
            <div className={styles.futureBox}>
              <h2 className={styles.futureTitle}>Rendimento</h2>
              <p className={styles.futureDescription}>
                Aqui ficará o painel de desempenho e as opções de configuração do usuário.
                Por enquanto, deixamos este espaço pronto para futuras melhorias.
              </p>
              <GraficoRendimento />
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
