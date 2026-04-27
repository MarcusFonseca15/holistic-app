import {
  calcularEmpurrao,
  type CompromissoRotina,
  detectarColisao,
  type DiaSemana,
  type NovoCompromisso,
} from "@/app/utils/rotina.utils";
import { prisma } from "@/lib/prisma";

// ── Helpers de conversão ──────────────────────────────────────────────────────

/*Extrai "HH:MM" de um DateTime do banco (que armazena o horário em UTC) */
function extrairHora(data: Date): string {
  return data.toISOString().slice(11, 16);
}

/*Extrai o dia da semana (0-6) de um DateTime */
function extrairDia(data: Date): DiaSemana {
  return data.getUTCDay() as DiaSemana;
}

// ── Listagem ──────────────────────────────────────────────────────────────────

export async function listarRotina(
  usuarioId: string,
): Promise<CompromissoRotina[]> {
  const [tarefas, eventos] = await Promise.all([
    prisma.tarefa.findMany({
      where: { usuarioId, eRotina: true, estaConcluida: false },
      select: {
        id: true,
        titulo: true,
        inicioPrevisto: true,
        fimPrevisto: true,
        diaSemana: true,
      },
    }),
    prisma.evento.findMany({
      where: { usuarioId, eRotina: true},
      select: {
        id: true,
        titulo: true,
        dataInicio: true,
        dataFim: true,
        diaSemana: true,
      },
    }),
  ]);

  const compromissosTarefas = tarefas
    .filter((t) => t.inicioPrevisto && t.fimPrevisto && t.diaSemana !== null)
    .map((t) => ({
      id: t.id,
      titulo: t.titulo,
      diaSemana: diasemanaEnumParaNumero(t.diaSemana!), // converte enum → 0-6
      horaInicio: extrairHora(t.inicioPrevisto!),
      horaFim: extrairHora(t.fimPrevisto!),
      tipo: "TAREFA" as const,
    }));

  const compromissosEventos: CompromissoRotina[] = eventos.map((e) => ({
    id: e.id,
    titulo: e.titulo,
    diaSemana: diasemanaEnumParaNumero(e.diaSemana!),
    horaInicio: extrairHora(e.dataInicio),   // era e.inicioPrevisto
    horaFim: extrairHora(e.dataFim),         // era e.fimPrevisto
    tipo: "EVENTO" as const,
  }));

  return [...compromissosTarefas, ...compromissosEventos];
}

const ENUM_PARA_NUMERO: Record<string, DiaSemana> = {
  DOMINGO: 0,
  SEGUNDA: 1,
  TERCA: 2,
  QUARTA: 3,
  QUINTA: 4,
  SEXTA: 5,
  SABADO: 6,
};

function diasemanaEnumParaNumero(dia: string): DiaSemana {
  return ENUM_PARA_NUMERO[dia] ?? 1;
}

// ── Verificação de colisão ────────────────────────────────────────────────────

export async function verificarColisao(
  usuarioId: string,
  novo: NovoCompromisso,
) {
  const existentes = await listarRotina(usuarioId);
  return detectarColisao(novo, existentes);
}

// ── Empurrão em cadeia ────────────────────────────────────────────────────────

export async function aplicarEmpurrao(
  usuarioId: string,
  params: NovoCompromisso & { substituirId?: string },
) {
  const existentes = await listarRotina(usuarioId);

  // Se for substituição, remove o conflitante da lista antes de calcular
  const base = params.substituirId
    ? existentes.filter((c) => c.id !== params.substituirId)
    : existentes;

  const resultado = calcularEmpurrao(params, base);
  if (!resultado.sucesso) return resultado;

  // Aplica todos os ajustes em uma única transação
  await prisma.$transaction(
    resultado.ajustes.map((ajuste) => {
      // Descobre se é tarefa ou evento para atualizar o campo correto
      const compromisso = existentes.find((c) => c.id === ajuste.id);
      if (!compromisso) return prisma.$queryRaw`SELECT 1`; // no-op

      if (compromisso.tipo === "TAREFA") {
        return prisma.tarefa.update({
          where: { id: ajuste.id },
          data: {
            inicioPrevisto: montarDateTime(ajuste.novaHoraInicio),
            fimPrevisto: montarDateTime(ajuste.novaHoraFim),
          },
        });
      } else {
        return prisma.evento.update({
          where: { id: ajuste.id },
          data: {
            dataInicio: montarDateTime(ajuste.novaHoraInicio),
            dataFim: montarDateTime(ajuste.novaHoraFim),
          },
        });
      }
    }),
  );

  // Remove o substituído, se houver
  if (params.substituirId) {
    const alvo = existentes.find((c) => c.id === params.substituirId);
    if (alvo?.tipo === "TAREFA") {
      await prisma.tarefa.delete({ where: { id: params.substituirId } });
    } else if (alvo?.tipo === "EVENTO") {
      await prisma.evento.delete({ where: { id: params.substituirId } });
    }
  }

  return resultado;
}

// ── Helper ────────────────────────────────────────────────────────────────────

/**
 * Monta um Date a partir de "HH:MM" usando hoje como data base.
 * Para a rotina, o dia da semana vem do campo diaSemana — a data absoluta
 * no banco é apenas um veículo para o horário. O frontend interpreta o
 * diaSemana para exibir na grade correta.
 */
function montarDateTime(hora: string): Date {
  const [h, m] = hora.split(":").map(Number);
  const d = new Date();
  d.setUTCHours(h, m, 0, 0);
  return d;
}
