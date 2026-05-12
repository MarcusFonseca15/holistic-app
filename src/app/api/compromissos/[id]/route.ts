import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";

import { AtualizarCompromissoSchema } from "../compromissos.dto";
import {
  editarCompromisso,
  listarCompromissos,
  removerCompromisso,
} from "../compromissos.service";
import { buscarCompromissoPorId } from "../compromissos.repository";

/**
 * Buscar compromisso por ID
 * @response CompromissoSchema
 * @tag Rotina
 * @openapi
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json({ error: "Usuário não autorizado" }, { status: 401 });
  }

  const { id } = await params;
  const compromisso = await buscarCompromissoPorId(id, sessao.user.id);

  if (!compromisso) {
    return NextResponse.json({ error: "Compromisso não encontrado" }, { status: 404 });
  }

  return NextResponse.json(compromisso);
}

/**
 * Atualizar compromisso
 * @description Atualiza um compromisso individual da grade. Valida colisão de horário.
 * @body AtualizarCompromissoSchema
 * @response CompromissoSchema
 * @tag Rotina
 * @openapi
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json({ error: "Usuário não autorizado" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();
  const parsed = AtualizarCompromissoSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const atualizado = await editarCompromisso(id, sessao.user.id, parsed.data);
    return NextResponse.json(atualizado);
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    const status = mensagem.includes("Conflito") ? 409 : 422;
    return NextResponse.json({ error: mensagem }, { status });
  }
}

/**
 * Deletar compromisso
 * @response 204
 * @tag Rotina
 * @openapi
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json({ error: "Usuário não autorizado" }, { status: 401 });
  }

  const { id } = await params;

  try {
    await removerCompromisso(id, sessao.user.id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    return NextResponse.json({ error: mensagem }, { status: 422 });
  }
}