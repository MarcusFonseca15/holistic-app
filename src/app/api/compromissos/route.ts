import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";

import { CriarCompromissoSchema } from "./compromissos.dto";
import { cadastrarCompromisso, listarCompromissos } from "./compromissos.service";

/**
 * Listar compromissos da rotina
 * @description Retorna todos os compromissos do usuário autenticado, ordenados por dia e hora.
 * @response CompromissoSchema[]
 * @tag Rotina
 * @openapi
 */
export async function GET() {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json({ error: "Usuário não autorizado" }, { status: 401 });
  }

  const compromissos = await listarCompromissos(sessao.user.id);
  return NextResponse.json(compromissos);
}

/**
 * Criar compromisso(s) de rotina
 * @description Cria um ou mais blocos de horário para um compromisso.
 * Cada bloco representa um dia/horário específico (ex: segunda 14h e quarta 14h).
 * Todos os blocos são criados em uma única transação.
 * Retorna erro 409 se algum bloco colidir com compromisso existente.
 * @body CriarCompromissoSchema
 * @response 201 CompromissoSchema[]
 * @tag Rotina
 * @openapi
 */
export async function POST(req: NextRequest) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json({ error: "Usuário não autorizado" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = CriarCompromissoSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const criados = await cadastrarCompromisso(parsed.data, sessao.user.id);
    return NextResponse.json(criados, { status: 201 });
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    const status = mensagem.includes("Conflito") ? 409 : 422;
    return NextResponse.json({ error: mensagem }, { status });
  }
}