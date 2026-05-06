import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { DateTime } from "luxon";

import VerticalMenu from "@/app/components/VerticalMenu/VerticalMenu";
import AgendaClient from "@/app/components/AgendaCliente/AgendaCliente";
import ActionBarClient from "@/app/components/ActionBarClient/ActionBarClient";
import Greeting from "@/app/components/Greetings/Greetings";

import styles from "./agenda.module.scss";

export default async function AgendaPage() {
  const sessao = await auth.api.getSession({ headers: await headers() });

  if (!sessao) {
    redirect("/login");
  }

  const nomeUsuario = sessao.user?.name ?? null;
  const zone = "America/Bahia"; // or derive from session/user preference
  const initialDate =
    DateTime.now().setZone(zone).toISODate() ?? DateTime.now().toISODate()!; // 'yyyy-MM-dd'

  return (
    <div className={styles.agendaContainer}>
      <aside className={styles.agendaMenu}>
        <VerticalMenu />
      </aside>

      <div className={styles.agendaContent}>
        <header className={styles.agendaHeader}>
          <Greeting nome={nomeUsuario} />
        </header>

        <div className={styles.agendaActions}>
          <ActionBarClient initialDate={initialDate} />
        </div>

        <main className={styles.agendaMain}>
          <AgendaClient />
        </main>
      </div>
    </div>
  );
}
