import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";

import { executarAjusteAutomatico } from "./ajuste.service";

/**
 * Executar ajuste automático manualmente
 * @description Redistribui tarefas pendentes do passado para os próximos dias disponíveis,
 * respeitando a carga máxima diária e os horários livres entre eventos.
 * Em produção este endpoint é chamado pelo cron job de meia-noite.
 * Também pode ser chamado manualmente (ex: tela de teste, cron externo).
 *
 * @body { dataSimulada?: string } — ISO date opcional para simular uma data diferente de "agora"
 * @response 200 { tarefasRealocadas, tarefasSemVaga, detalhes[] }
 * @response 401 Usuário não autorizado
 * @response 500 Erro interno
 * @tag AjusteAutomatico
 * @openapi
 */
export async function POST(req: NextRequest) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json(
      { error: "Usuário não autorizado" },
      { status: 401 },
    );
  }

  try {
    const body = await req.json().catch(() => ({}));

    // Permite injetar uma data simulada para testes (ex: "2026-05-10T00:00:00Z")
    const agora = body?.dataSimulada ? new Date(body.dataSimulada) : undefined;

    if (agora && isNaN(agora.getTime())) {
      return NextResponse.json(
        { error: "dataSimulada inválida. Use ISO 8601." },
        { status: 400 },
      );
    }

    const resultado = await executarAjusteAutomatico(sessao.user.id, agora);

    return NextResponse.json(resultado);
  } catch (error) {
    console.error("[POST /api/ajuste-automatico] erro:", error);
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    return NextResponse.json({ error: mensagem }, { status: 500 });
  }
}
