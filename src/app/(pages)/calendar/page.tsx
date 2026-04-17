import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { DateTime } from "luxon";

import AgendaTestClient from "./AgendaTestClient";

export default async function AgendaPage() {
  const sessao = await auth.api.getSession({ headers: await headers() });

  if (!sessao) {
    redirect("/login");
  }

  const nomeUsuario = sessao.user?.name ?? null;
  const zone = "America/Bahia"; // or derive from session/user preference
  const initialDate = DateTime.now().setZone(zone).toISODate(); // 'yyyy-MM-dd'

  return <AgendaTestClient nomeUsuario={nomeUsuario} initialDate={initialDate} zone={zone} />;
}