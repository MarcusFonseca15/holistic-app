import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

import VerticalMenu from '@/app/components/VerticalMenu/VerticalMenu';
import LogoutButton from '@/app/components/LogoutButton/LogoutButton';

export default async function AgendaPage() {
  const sessao = await auth.api.getSession({ headers: await headers() });

  if (!sessao) {
      redirect("/login");
  }
  
  return (
    <div style={{ display: 'flex' }}>
      <VerticalMenu />
      <div style={{ flex: 1 }}>
        <LogoutButton />
      </div>
    </div>
  );
}