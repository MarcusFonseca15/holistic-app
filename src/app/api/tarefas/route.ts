import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";

import { CriarTarefaSchema } from "./tarefas.dto";
import { cadastrarTarefa, listarTarefas, listarTarefasPorData, listarTarefasPorIntervalo } from "./tarefas.service";

/**
Listar todas as tarefas ou tarefas de um dia específico
@description Retorna as tarefas do usuário autenticado. *
- Sem date/tz: retorna todas as tarefas.
- Com date (YYYY-MM-DD) ou tz (IANA): retorna tarefas do dia especificado (date interpretada no fuso do cliente). Suporta busca por termo (q) e paginação (page, limit). *
Regras de data (busca por dia):
1. Se concluidaEm estiver preenchida → usa concluidaEm (precedência).
2. Senão:
- Se inicioPrevisto e fimPrevisto existem → inclui se intervalos intersectam o dia.
- Se só inicioPrevisto existe (fimPrevisto null) → inclui se inicioPrevisto estiver no dia.
- Se inicioPrevisto for null → usa criadaEm como fallback. *
@queryParam q string - termo para busca em título/descrição (optional)
@queryParam date string - YYYY-MM-DD (interpreted no tz do cliente) (optional)
@queryParam tz string - IANA timezone, ex: "America/Sao_Paulo" (optional)
@queryParam page integer - página (1-based) para paginação (default: 1) (aplicado quando date/tz presentes)
@queryParam limit integer - itens por página (default: 100) (aplicado quando date/tz presentes) *
@response 200 - Se busca por dia: { data: TarefaSchema[], meta: { total, page, limit } }
@response 200 - Se sem date/tz: TarefaSchema[] (lista completa)
@response 400 - Date inválido (use YYYY-MM-DD) ou tz inválido
@response 401 - Usuário não autorizado
@response 500 - Erro interno *
@tag Tarefas
@openapi 
*/

export async function GET(req: NextRequest) {
  try {
    const sessao = await auth.api.getSession({ headers: await headers() });
    if (!sessao) {
      return NextResponse.json({ error: "Usuário não autorizado" }, { status: 401 });
    }

    const url = new URL(req.url);
    const termo = url.searchParams.get("q") ?? undefined;
    const date = url.searchParams.get("date") ?? undefined; // YYYY-MM-DD
    const start = url.searchParams.get("start") ?? undefined; // YYYY-MM-DD
    const end = url.searchParams.get("end") ?? undefined; // YYYY-MM-DD
    const tz = url.searchParams.get("tz") ?? undefined; // IANA timezone (optional)
    const page = parseInt(url.searchParams.get("page") ?? "1", 10) || 1;
    const limit = parseInt(url.searchParams.get("limit") ?? "100", 10) || 100;

    const isRangeQuery = Boolean(start && end);
    const isDateQuery = !isRangeQuery && Boolean(date || tz);

    if (isRangeQuery) {
      if (start && !/^\d{4}-\d{2}-\d{2}$/.test(start)) {
        return NextResponse.json({ error: "Parâmetro start inválido. Use YYYY-MM-DD." }, { status: 400 });
      }
      if (end && !/^\d{4}-\d{2}-\d{2}$/.test(end)) {
        return NextResponse.json({ error: "Parâmetro end inválido. Use YYYY-MM-DD." }, { status: 400 });
      }

      if (tz) {
        try {
          Intl.DateTimeFormat(undefined, { timeZone: tz });
        } catch {
          return NextResponse.json({ error: "Timezone (tz) inválido." }, { status: 400 });
        }
      }

      const { tarefas, total, page: outPage, limit: outLimit } = await listarTarefasPorIntervalo(
        sessao.user.id,
        start!,
        end!,
        tz,
        termo,
        page,
        limit,
      );

      return NextResponse.json({ data: tarefas, meta: { total, page: outPage, limit: outLimit } });
    }

    if (isDateQuery) {
      // basic validation for date if provided
      if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return NextResponse.json({ error: "Parâmetro date inválido. Use YYYY-MM-DD." }, { status: 400 });
      }

      if (tz) {
        try {
          // best-effort validation of IANA timezone
          Intl.DateTimeFormat(undefined, { timeZone: tz });
        } catch {
          return NextResponse.json({ error: "Timezone (tz) inválido." }, { status: 400 });
        }
      }

      // chama service de tarefas por data (interpreta date no timezone do cliente)
      const { tarefas, total, page: outPage, limit: outLimit } = await listarTarefasPorData(
        sessao.user.id,
        date,
        tz,
        termo,
        page,
        limit,
      );

      return NextResponse.json({ data: tarefas, meta: { total, page: outPage, limit: outLimit } });
    }

    // fallback: listar todas as tarefas (comportamento anterior)
    const tarefas = await listarTarefas(sessao.user.id, termo);

    return NextResponse.json(tarefas);
  } catch (err) {
    console.error("GET /api/tarefas error", err);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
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
