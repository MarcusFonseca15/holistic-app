import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";

import { listarTarefasAtrasadas } from "../tarefas.service";

/**
 * Listar tarefas atrasadas
 * @description Retorna tarefas com deadline definido ultrapassado, ainda não concluídas.
 * Ordenadas por peso de prioridade (maiores primeiro) e depois por data de vencimento.
 * Usada pelo ajuste automático e pela tela de atrasos do usuário.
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

  const tarefas = await listarTarefasAtrasadas(sessao.user.id);
  return NextResponse.json(tarefas);
}
