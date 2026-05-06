import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { pullDaNuvem } from "@/repositories/sync/sync-engine";

export async function POST() {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao)
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  await pullDaNuvem(sessao.user.id);
  return NextResponse.json({ ok: true });
}
