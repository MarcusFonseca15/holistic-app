import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { AtualizarSubtarefaSchema } from "@/app/api/tarefas/tarefas.dto";
import {
  editarSubtarefa,
  removerSubtarefa,
} from "@/app/api/tarefas/tarefas.service";
import { auth } from "@/lib/auth";

/**
 * Atualizar subtarefa
 * @description Atualiza título, conclusão ou ordem de uma subtarefa individual.
 * @body AtualizarSubtarefaSchema
 * @response SubtarefaSchema
 * @tag Subtarefas
 * @openapi
 */
export async function PATCH(
  req: NextRequest,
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
  const body = await req.json();

  const parsed = AtualizarSubtarefaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const subtarefa = await editarSubtarefa(id, sessao.user.id, parsed.data);
    return NextResponse.json(subtarefa);
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    return NextResponse.json({ error: mensagem }, { status: 422 });
  }
}

/**
 * Deletar subtarefa
 * @description Remove uma subtarefa individualmente.
 * @response 204
 * @tag Subtarefas
 * @openapi
 */
export async function DELETE(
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
    await removerSubtarefa(id, sessao.user.id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    return NextResponse.json({ error: mensagem }, { status: 422 });
  }
}
