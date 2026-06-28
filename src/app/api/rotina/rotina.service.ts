import {
  diaSemanaLocalDeDate,
  extrairHoraLocal,
} from "@/app/utils/dates.utils";
import {
  type CompromissoRotina,
  type DiaSemana,
} from "@/app/utils/rotina.utils";
import { prisma } from "@/lib/prisma";

// ── Listagem ──────────────────────────────────────────────────────────────────

export async function listarRotina(usuarioId: string): Promise<CompromissoRotina[]> {
  const [tarefas, eventos] = await Promise.all([
    prisma.tarefa.findMany({
      where: { usuarioId, eRotina: true, estaConcluida: false },
      select: { id: true, titulo: true, inicioPrevisto: true, fimPrevisto: true, cor: true },
    }),
    prisma.evento.findMany({
      where: { usuarioId, eRotina: true },
      select: { id: true, titulo: true, dataInicio: true, dataFim: true, cor: true },
    }),
  ]);
 
  const compromissosTarefas: CompromissoRotina[] = tarefas
    .filter((t) => t.inicioPrevisto && t.fimPrevisto)
    .map((t) => ({
      id: t.id,
      titulo: t.titulo,
      diaSemana: diaSemanaLocalDeDate(t.inicioPrevisto!) as DiaSemana,
      horaInicio: extrairHoraLocal(t.inicioPrevisto!),
      horaFim: extrairHoraLocal(t.fimPrevisto!),
      tipo: "TAREFA" as const,
      cor: t.cor ?? null,
    }));
 
  const compromissosEventos: CompromissoRotina[] = eventos.map((e) => ({
    id: e.id,
    titulo: e.titulo,
    diaSemana: diaSemanaLocalDeDate(e.dataInicio) as DiaSemana,
    horaInicio: extrairHoraLocal(e.dataInicio),
    horaFim: extrairHoraLocal(e.dataFim),
    tipo: "EVENTO" as const,
    cor: e.cor ?? null,
  }));
 
  return [...compromissosTarefas, ...compromissosEventos];
}