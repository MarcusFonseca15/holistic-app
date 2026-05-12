import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";

import { CriarEventoSchema } from "./eventos.dto";
import { cadastrarEvento, listarEventos, listarEventosPorData } from "./eventos.service";
/**
 * Listar eventos
 * @description Retorna eventos do usuário autenticado.
 *
 * - Sem date/tz: retorna todos os eventos.
 * - Com date (YYYY-MM-DD) ou tz (IANA): retorna eventos do dia especificado (date interpretada no fuso do cliente).
 *   Suporta busca por termo (q) e paginação (page, limit).
 *
 * Regras de data (busca por dia):
 * - Eventos que intersectam o intervalo [início do dia, fim do dia]
 *
 * @queryParam q string - termo para busca em título/descrição (optional)
 * @queryParam date string - YYYY-MM-DD (interpretada no tz do cliente) (optional)
 * @queryParam tz string - IANA timezone, ex: "America/Sao_Paulo" (optional)
 * @queryParam page integer - página (1-based) para paginação (default: 1) (aplicado quando date/tz presentes)
 * @queryParam limit integer - itens por página (default: 100) (aplicado quando date/tz presentes)
 *
 * @response 200 - Se busca por dia: { data: EventoSchema[], meta: { total, page, limit } }
 * @response 200 - Se sem date/tz: EventoSchema[] (lista completa)
 * @response 400 - Date inválido (use YYYY-MM-DD) ou tz inválido
 * @response 401 - Usuário não autorizado
 * @response 500 - Erro interno
 * @tag Eventos
 * @openapi
 */
export async function GET(req: NextRequest) {
  try {
    const sessao = await auth.api.getSession({ headers: await headers() });
    if (!sessao) {
      return NextResponse.json(
        { error: "Usuário não autorizado" },
        { status: 401 },
      );
    }

    const url = new URL(req.url);
    const termo = url.searchParams.get("q") ?? undefined;
    const date = url.searchParams.get("date") ?? undefined; // YYYY-MM-DD
    const tz = url.searchParams.get("tz") ?? undefined; // IANA timezone (optional)
    const page = parseInt(url.searchParams.get("page") ?? "1", 10) || 1;
    const limit = parseInt(url.searchParams.get("limit") ?? "100", 10) || 100;

    // If date param is provided (or tz), use the per-day endpoint
    const isDateQuery = Boolean(date || tz);

    if (isDateQuery) {
      // basic validation for date if provided
      if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return NextResponse.json(
          { error: "Parâmetro date inválido. Use YYYY-MM-DD." },
          { status: 400 },
        );
      }

      if (tz) {
        try {
          // best-effort validation of IANA timezone
          Intl.DateTimeFormat(undefined, { timeZone: tz });
        } catch {
          return NextResponse.json(
            { error: "Timezone (tz) inválido." },
            { status: 400 },
          );
        }
      }

      // chama service de eventos por data (interpreta date no timezone do cliente)
      const { eventos, total, page: outPage, limit: outLimit } = await listarEventosPorData(
        sessao.user.id,
        date,
        tz,
        termo,
        page,
        limit,
      );

      return NextResponse.json(
        { data: eventos, meta: { total, page: outPage, limit: outLimit } },
      );
    }

    // fallback: listar todos os eventos (comportamento anterior)
    const eventos = await listarEventos(sessao.user.id, termo);

    return NextResponse.json(eventos);
  } catch (err) {
    console.error("GET /api/eventos error", err);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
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
