import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";

import { listarRotina } from "./rotina.service";

/**
 * Listar compromissos do modo rotina
 * @description Retorna todas as tarefas e eventos com eRotina: true do usuário,
 * formatados para a grade semanal.
 * @response CompromissoRotina[]
 * @tag Rotina
 * @openapi
 */
export async function GET() {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json(
      { error: "Usuário não autorizado" },
      { status: 401 },
    );
  }

  const compromissos = await listarRotina(sessao.user.id);
  return NextResponse.json(compromissos);
}
