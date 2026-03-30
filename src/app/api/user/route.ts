import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function GET() {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json({ error: "Usuário não autorizado" }, { status: 401 });
  }

  return NextResponse.json({ user: sessao.user });
}
