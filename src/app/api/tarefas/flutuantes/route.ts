import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";

import { listarTarefasFlutuantes } from "../tarefas.service";

/**
 * Listar tarefas flutuantes
 * @description Retorna tarefas com prioridade NORMAL ou sem prioridade da "Maybe-list".
 * Essas tarefas não entram no ajuste automático e não possuem deadline definido.
 * @response TarefaSchema[]
 * @tag Tarefas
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

  const tarefas = await listarTarefasFlutuantes(sessao.user.id);
  return NextResponse.json(tarefas);
}
