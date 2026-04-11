import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";

import { concluirTarefa } from "../../tarefas.service";

/**
 * Concluir uma tarefa
 * @description Marca a tarefa como concluída, preenchendo atributo 'concluidaEm' automaticamente.
 * Se a tarefa tiver subtarefas pendentes, retorna erro 422.
 * @response TarefaSchema
 * @tag Tarefas
 * @openapi
 */
export async function PATCH(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json(
      { error: "Usuário não autorizado" },
      { status: 401 },
    );
  }

  const { id } = await params;

  try {
    const tarefa = await concluirTarefa(id, sessao.user.id);
    return NextResponse.json(tarefa);
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    return NextResponse.json({ error: mensagem }, { status: 422 });
  }
}
