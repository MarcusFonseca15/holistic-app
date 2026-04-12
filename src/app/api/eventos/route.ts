import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";

import { CriarEventoSchema } from "./eventos.dto";
import { cadastrarEvento, listarEventos } from "./eventos.service";
/**
 * Listar todos os Eventos
 * @description Retorna todos os Eventos do usuário autenticado.
 * @response EventoSchema[]
 * @tag Eventos
 * @openapi
 */
export async function GET(req: NextRequest) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) {
    return NextResponse.json(
      { error: "Usuário não autorizado" },
      { status: 401 },
    );
  }

  const url = new URL(req.url);
  const termo = url.searchParams.get("q") ?? undefined;

  const Eventos = await listarEventos(sessao.user.id, termo);
  return NextResponse.json(Eventos);
}

/**
 * Criar novo Evento
 * @description Cria um novo Evento para o usuário.
 * @body CriarEventoSchema
 * @response 201:EventoSchema
 * @tag Eventos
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

  const parsed = CriarEventoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const novaEvento = await cadastrarEvento(parsed.data, sessao.user.id);
    return NextResponse.json(novaEvento, { status: 201 });
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro interno";
    return NextResponse.json({ error: mensagem }, { status: 422 });
  }
}
