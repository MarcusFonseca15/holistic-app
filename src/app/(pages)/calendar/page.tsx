import { DateTime } from "luxon";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

import Calendar from "./Calendar";

export default async function AgendaPage() {
  const sessao = await auth.api.getSession({ headers: await headers() });

  if (!sessao) {
    redirect("/login");
  }

  const nomeUsuario = sessao.user?.name ?? null;
  const zone = "America/Bahia";
  const initialDate = DateTime.now().setZone(zone).toISODate(); // 'yyyy-MM-dd'

  return (
    <Calendar nomeUsuario={nomeUsuario} initialDate={initialDate} zone={zone} />
  );
}
