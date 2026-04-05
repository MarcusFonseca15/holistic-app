import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { CriarSubtarefaSchema } from "@/app/api/tarefas/tarefas.dto";
import { adicionarSubtarefa } from "@/app/api/tarefas/tarefas.service";
import { auth } from "@/lib/auth";

/**
 * Adicionar subtarefa individual
 * @description Adiciona uma subtarefa a uma tarefa existente.
 * @body CriarSubtarefaSchema + tarefaId
 * @response 201:SubtarefaSchema
 * @tag Subtarefas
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

  const body = await req.json();
  const { tarefaId, ...resto } = body;

  if (!tarefaId || typeof tarefaId !== "string") {
    return NextResponse.json(
      { error: "tarefaId é obrigatório" },
      { status: 400 },
    );
  }

  const parsed = CriarSubtarefaSchema.safeParse(resto);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const subtarefa = await adicionarSubtarefa(
      tarefaId,
      sessao.user.id,
      parsed.data,
    );
    return NextResponse.json(subtarefa, { status: 201 });
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    return NextResponse.json({ error: mensagem }, { status: 422 });
  }
}
