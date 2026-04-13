import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";

import { AtualizarEventoSchema } from "../eventos.dto";
import { atualizarEvento, deletarEvento } from "../eventos.service";

/**
 * Deletar uma Evento por ID
 * @description Deleta um Evento específico do usuário.
 * @response 204
 * @tag Eventos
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
    await deletarEvento(id, sessao.user.id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    return NextResponse.json({ error: mensagem }, { status: 422 });
  }
}

/**
 * Buscar evento por ID
 * @description Retorna um evento específico com suas tags.
 * @response EventoSchema
 * @tag Eventos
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
  const { buscarEventoPorId } = await import("../eventos.repository");
  const evento = await buscarEventoPorId(id, sessao.user.id);

  if (!evento) {
    return NextResponse.json(
      { error: "Evento não encontrado" },
      { status: 404 },
    );
  }

  return NextResponse.json(evento);
}

/**
 * Atualizar um Evento por ID
 * @description Atualiza parcialmente um Evento do usuário.
 * @body AtualizarEventoSchema
 * @response EventoSchema
 * @tag Eventos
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

  const parsed = AtualizarEventoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const EventoAtualizado = await atualizarEvento(
      id,
      sessao.user.id,
      parsed.data,
    );
    return NextResponse.json(EventoAtualizado);
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    return NextResponse.json({ error: mensagem }, { status: 422 });
  }
}
