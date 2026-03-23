import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";

//-- Esquemas Zod
const TarefaSchema = z.object({
  id: z.string().cuid(),
  usuarioId: z.string(),
  titulo: z.string().min(1),
  descricao: z.string().nullable(),
  inicioPrevisto: z.coerce.date().nullable(),
  fimPrevisto: z.coerce.date().nullable(),
  duracaoEstimadaEmMin: z.number().nullable(),
  prioridade: z.enum(["BAIXA", "MEDIA", "ALTA"]).nullable(),
  status: z.enum(["PENDENTE", "EM_ANDAMENTO", "CONCLUIDA"]),
  ajusteAutomatico: z.boolean(),
  eRotina: z.boolean(),
  frequencia: z.enum(["DIARIA", "SEMANAL", "MENSAL", "ANUAL"]).nullable(),
  estaConcluida: z.boolean(),
  criadaEm: z.coerce.date(),
  concluidaEm: z.coerce.date().nullable(),
});

const CriarTarefaSchema = z.object({
  titulo: z.string().min(1, "O título é obrigatório"),
  usuarioId: z.string(),
  descricao: z.string().optional(),
  inicioPrevisto: z.coerce.date().optional(),
  fimPrevisto: z.coerce.date().optional(),
  duracaoEstimadaEmMin: z.number().optional(),
  prioridade: z.enum(["BAIXA", "MEDIA", "ALTA"]).optional(),
  ajusteAutomatico: z.boolean().optional(),
  eRotina: z.boolean().optional(),
  frequencia: z.enum(["DIARIA", "SEMANAL", "MENSAL", "ANUAL"]).optional(),
});

/**
 * Listar todas as tarefas
 * @description Retorna todas as tarefas do usuário autenticado.
 * @response TarefaSchema[]
 * @tag Tarefas
 * @openapi
 */
export async function GET() {
  const tarefas = await prisma.tarefa.findMany();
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
  const body = await req.json();
  const parsed = CriarTarefaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const novaTarefa = await prisma.tarefa.create({
    data: {
      titulo: parsed.data.titulo,
      descricao: parsed.data.descricao ?? null,
      inicioPrevisto: parsed.data.inicioPrevisto,
      fimPrevisto: parsed.data.fimPrevisto,
      duracaoEstimadaEmMin: parsed.data.duracaoEstimadaEmMin,
      prioridade: parsed.data.prioridade,
      ajusteAutomatico: parsed.data.ajusteAutomatico ?? false,
      eRotina: parsed.data.eRotina ?? false,
      frequencia: parsed.data.frequencia,
      usuarioId: parsed.data.usuarioId,
      status: "PENDENTE",
      estaConcluida: false,
    },
  });
  return NextResponse.json(novaTarefa, { status: 201 });
}
