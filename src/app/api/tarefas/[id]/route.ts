import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { obterTarefaRepository } from "@/lib/repository-factory";

import { AtualizarTarefaSchema } from "../tarefas.dto";
import { atualizarTarefa, deletarTarefa } from "../tarefas.service";

/**
 * Deletar uma tarefa por ID
 * @description Deleta uma tarefa específica do usuário.
 * @response 204
 * @tag Tarefas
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
    await deletarTarefa(id, sessao.user.id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    return NextResponse.json({ error: mensagem }, { status: 422 });
  }
}
/**
 * Buscar tarefa por ID
 * @description Retorna uma tarefa específica com suas subtarefas.
 * @response TarefaSchema
 * @tag Tarefas
 * @openapi
 */
export async function GET(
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
  const repo = obterTarefaRepository();
  const tarefa = await repo.buscarPorId(id, sessao.user.id);

  if (!tarefa) {
    return NextResponse.json(
      { error: "Tarefa não encontrada" },
      { status: 404 },
    );
  }

  return NextResponse.json(tarefa);
}

/**
 * Atualizar uma tarefa por ID
 * @description Atualiza parcialmente uma tarefa do usuário.
 * @body AtualizarTarefaSchema
 * @response TarefaSchema
 * @tag Tarefas
 * @openapi
 */
export async function PUT(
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

  const parsed = AtualizarTarefaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const tarefaAtualizada = await atualizarTarefa(
      id,
      sessao.user.id,
      parsed.data,
    );
    return NextResponse.json(tarefaAtualizada);
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    return NextResponse.json({ error: mensagem }, { status: 422 });
  }
}
