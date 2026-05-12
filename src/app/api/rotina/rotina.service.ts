import {
  diaSemanaLocalDeDate,
  extrairHoraLocal,
} from "@/app/utils/dates.utils";
import {
  calcularEmpurrao,
  type CompromissoRotina,
  detectarColisao,
  type DiaSemana,
  type NovoCompromisso,
} from "@/app/utils/rotina.utils";
import { prisma } from "@/lib/prisma";

// ── Listagem ──────────────────────────────────────────────────────────────────

export async function listarRotina(usuarioId: string): Promise<CompromissoRotina[]> {
  const [tarefas, eventos] = await Promise.all([
    prisma.tarefa.findMany({
      where: { usuarioId, eRotina: true, estaConcluida: false },
      select: { id: true, titulo: true, inicioPrevisto: true, fimPrevisto: true },
    }),
    prisma.evento.findMany({
      where: { usuarioId, eRotina: true },
      select: { id: true, titulo: true, dataInicio: true, dataFim: true },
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
    }));
 
  const compromissosEventos: CompromissoRotina[] = eventos.map((e) => ({
    id: e.id,
    titulo: e.titulo,
    diaSemana: diaSemanaLocalDeDate(e.dataInicio) as DiaSemana,
    horaInicio: extrairHoraLocal(e.dataInicio),
    horaFim: extrairHoraLocal(e.dataFim),
    tipo: "EVENTO" as const,
  }));
 
  return [...compromissosTarefas, ...compromissosEventos];
}
 
export async function verificarColisao(usuarioId: string, novo: NovoCompromisso) {
  const existentes = await listarRotina(usuarioId);
  return detectarColisao(novo, existentes);
}
 
export async function aplicarEmpurrao(
  usuarioId: string,
  params: NovoCompromisso & { substituirId?: string },
) {
  const existentes = await listarRotina(usuarioId);
  const base = params.substituirId
    ? existentes.filter((c) => c.id !== params.substituirId)
    : existentes;
 
  const resultado = calcularEmpurrao(params, base);
  if (!resultado.sucesso) return resultado;
 
  await prisma.$transaction(
    resultado.ajustes.map((ajuste) => {
      const compromisso = existentes.find((c) => c.id === ajuste.id);
      if (!compromisso) return prisma.$queryRaw`SELECT 1`;
      if (compromisso.tipo === "TAREFA") {
        return prisma.tarefa.update({
          where: { id: ajuste.id },
          data: { inicioPrevisto: montarDateTime(ajuste.novaHoraInicio), fimPrevisto: montarDateTime(ajuste.novaHoraFim) },
        });
      } else {
        return prisma.evento.update({
          where: { id: ajuste.id },
          data: { dataInicio: montarDateTime(ajuste.novaHoraInicio), dataFim: montarDateTime(ajuste.novaHoraFim) },
        });
      }
    }),
  );
 
  if (params.substituirId) {
    const alvo = existentes.find((c) => c.id === params.substituirId);
    if (alvo?.tipo === "TAREFA") await prisma.tarefa.delete({ where: { id: params.substituirId } });
    else if (alvo?.tipo === "EVENTO") await prisma.evento.delete({ where: { id: params.substituirId } });
  }
 
  return resultado;
}
 
function montarDateTime(hora: string): Date {
  const [h, m] = hora.split(":").map(Number);
  const d = new Date();
  d.setUTCHours(h, m, 0, 0);
  return d;
}