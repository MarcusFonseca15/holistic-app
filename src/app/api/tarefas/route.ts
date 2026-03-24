import { error } from "console";
import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";

import { CriarTarefaSchema } from "./tarefas.dto";
import { cadastrarTarefa, listarTarefas } from "./tarefas.service";
/**
 * Listar todas as tarefas
 * @description Retorna todas as tarefas do usuário autenticado.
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

  const tarefas = await listarTarefas(sessao.user.id);
  return NextResponse.json(tarefas);
}

/**
 * Criar nova tarefa
 * @description Cria uma nova tarefa para o usuário.
 * @body CriarTarefaSchema
 * @response 201:TarefaSchema
 * @tag Tarefas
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

  const parsed = CriarTarefaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const novaTarefa = await cadastrarTarefa(parsed.data, sessao.user.id);
    return NextResponse.json(novaTarefa, { status: 201 });
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    return NextResponse.json({ error: mensagem }, { status: 422 });
  }
}
