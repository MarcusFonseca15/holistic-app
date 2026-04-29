import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { executarSync } from "repositories/sync/sync-engine";

import { auth } from "@/lib/auth";

export async function POST() {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const resultado = await executarSync();
  return NextResponse.json(resultado);
}
