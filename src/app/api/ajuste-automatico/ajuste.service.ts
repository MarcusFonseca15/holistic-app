import { DateTime } from "luxon";

import { PESO_PRIORIDADE, type Prioridade } from "@/app/utils/prioridade.utils";

import {
  buscarCargaMaxima,
  buscarEventosDoDia,
  buscarTarefasDoDia,
  buscarTarefasParaAjuste,
  realocarTarefa,
} from "./ajuste.repository";

// Janela de trabalho diária considerada pelo ajuste (06h–23h)
const HORA_INICIO_JANELA = 6;
const HORA_FIM_JANELA = 23;

// Máximo de dias no futuro que o ajuste pode empurrar uma tarefa sem deadline
const MAX_DIAS_FUTURO = 90;

interface BlocoOcupado {
  inicio: DateTime;
  fim: DateTime;
}

interface ResultadoAjuste {
  tarefasRealocadas: number;
  tarefasSemVaga: number;
  detalhes: Array<{
    tarefaId: string;
    titulo: string;
    novoInicio: string | null;
    novoFim: string | null;
    motivo: string;
  }>;
}

/**
 * Encontra o primeiro slot disponível no dia que comporte a duração necessária,
 * sem colidir com blocos já ocupados (tarefas + eventos).
 *
 * Retorna o horário de início do slot, ou null se não houver espaço.
 */
function encontrarSlotNoDia(
  diaUtc: DateTime,
  duracaoEmMin: number,
  blocosOcupados: BlocoOcupado[],
): DateTime | null {
  const janelaInicio = diaUtc.set({
    hour: HORA_INICIO_JANELA,
    minute: 0,
    second: 0,
    millisecond: 0,
  });
  const janelaFim = diaUtc.set({
    hour: HORA_FIM_JANELA,
    minute: 0,
    second: 0,
    millisecond: 0,
  });

  // Ordena blocos por início
  const blocos = [...blocosOcupados].sort(
    (a, b) => a.inicio.toMillis() - b.inicio.toMillis(),
  );

  // Candidatos: inicio da janela + logo após cada bloco ocupado
  const candidatos: DateTime[] = [janelaInicio];
  for (const bloco of blocos) {
    if (bloco.fim > janelaInicio) {
      candidatos.push(bloco.fim);
    }
  }

  for (const candidato of candidatos) {
    if (candidato < janelaInicio) continue;

    const fimCandidato = candidato.plus({ minutes: duracaoEmMin });

    if (fimCandidato > janelaFim) break; // não cabe mais no dia

    // Verifica se o slot [candidato, fimCandidato] colide com algum bloco
    const colide = blocos.some(
      (b) => candidato < b.fim && fimCandidato > b.inicio,
    );

    if (!colide) return candidato;
  }

  return null;
}

/**
 * Monta a lista de blocos ocupados de um dia combinando tarefas e eventos existentes.
 */
function montarBlocosOcupados(
  tarefas: Array<{ inicioPrevisto: Date | null; fimPrevisto: Date | null }>,
  eventos: Array<{ dataInicio: Date | null; dataFim: Date | null }>,
): BlocoOcupado[] {
  const blocos: BlocoOcupado[] = [];

  for (const t of tarefas) {
    if (t.inicioPrevisto && t.fimPrevisto) {
      blocos.push({
        inicio: DateTime.fromJSDate(t.inicioPrevisto).toUTC(),
        fim: DateTime.fromJSDate(t.fimPrevisto).toUTC(),
      });
    }
  }

  for (const ev of eventos) {
    if (ev.dataInicio && ev.dataFim) {
      blocos.push({
        inicio: DateTime.fromJSDate(ev.dataInicio).toUTC(),
        fim: DateTime.fromJSDate(ev.dataFim).toUTC(),
      });
    }
  }

  return blocos;
}

/**
 * Executa o ajuste automático para um usuário.
 *
 * Algoritmo:
 * 1. Busca todas as tarefas pendentes/em andamento com ajusteAutomatico=true do passado
 * 2. Ordena por: deadline mais próximo primeiro → peso maior primeiro (evita saturar dias com ALTAs)
 * 3. Para cada tarefa:
 *    a. Calcula a duração (duracaoEstimadaEmMin ou diferença de datas ou fallback 60min)
 *    b. Varre dias futuros até encontrar um com:
 *       - carga + peso da tarefa <= cargaMaxima
 *       - slot de horário disponível para o bloco inteiro
 *       - data dentro do deadline (se houver)
 *    c. Realoca a tarefa para esse slot
 */
export async function executarAjusteAutomatico(
  usuarioId: string,
  agora?: Date, // injetável para testes
): Promise<ResultadoAjuste> {
  const dataBase = agora ? DateTime.fromJSDate(agora).toUTC() : DateTime.utc();
  const inicioDoDiaAtual = dataBase.startOf("day").toJSDate();

  const [tarefas, cargaMaxima] = await Promise.all([
    buscarTarefasParaAjuste(usuarioId, inicioDoDiaAtual),
    buscarCargaMaxima(usuarioId),
  ]);

  // Ordena: deadline mais próximo primeiro, depois por peso descendente
  // Tarefas sem deadline vão para o final
  const tarefasOrdenadas = [...tarefas].sort((a, b) => {
    const temDeadlineA =
      a.fimPrevisto &&
      a.fimPrevisto.toDateString() !== a.criadaEm.toDateString();
    const temDeadlineB =
      b.fimPrevisto &&
      b.fimPrevisto.toDateString() !== b.criadaEm.toDateString();

    if (temDeadlineA && !temDeadlineB) return -1;
    if (!temDeadlineA && temDeadlineB) return 1;

    if (temDeadlineA && temDeadlineB) {
      const diffData = a.fimPrevisto!.getTime() - b.fimPrevisto!.getTime();
      if (diffData !== 0) return diffData;
    }

    const pesoA = PESO_PRIORIDADE[(a.prioridade as Prioridade) ?? "NORMAL"];
    const pesoB = PESO_PRIORIDADE[(b.prioridade as Prioridade) ?? "NORMAL"];
    return pesoB - pesoA;
  });

  // Cache de carga por dia (mapa: "YYYY-MM-DD" -> peso acumulado)
  // Populado sob demanda para evitar N queries desnecessárias
  const cacheCarga = new Map<string, number>();
  const cacheBlocos = new Map<string, BlocoOcupado[]>();

  const obterCargaDoDia = async (diaUtc: DateTime): Promise<number> => {
    const chave = diaUtc.toISODate()!;
    if (cacheCarga.has(chave)) return cacheCarga.get(chave)!;

    const start = diaUtc.startOf("day").toJSDate();
    const end = diaUtc.endOf("day").toJSDate();
    const tarefasDoDia = await buscarTarefasDoDia(usuarioId, start, end);
    const carga = tarefasDoDia.reduce(
      (soma, t) =>
        soma + (PESO_PRIORIDADE[(t.prioridade as Prioridade) ?? "NORMAL"] ?? 0),
      0,
    );
    cacheCarga.set(chave, carga);
    return carga;
  };

  const obterBlocosDoDia = async (
    diaUtc: DateTime,
  ): Promise<BlocoOcupado[]> => {
    const chave = diaUtc.toISODate()!;
    if (cacheBlocos.has(chave)) return cacheBlocos.get(chave)!;

    const start = diaUtc.startOf("day").toJSDate();
    const end = diaUtc.endOf("day").toJSDate();
    const [tarefasDoDia, eventosDoDia] = await Promise.all([
      buscarTarefasDoDia(usuarioId, start, end),
      buscarEventosDoDia(usuarioId, start, end),
    ]);
    const blocos = montarBlocosOcupados(tarefasDoDia, eventosDoDia);
    cacheBlocos.set(chave, blocos);
    return blocos;
  };

  const atualizarCache = (
    diaUtc: DateTime,
    peso: number,
    novoBloco: BlocoOcupado,
  ) => {
    const chave = diaUtc.toISODate()!;
    cacheCarga.set(chave, (cacheCarga.get(chave) ?? 0) + peso);
    const blocos = cacheBlocos.get(chave) ?? [];
    blocos.push(novoBloco);
    cacheBlocos.set(chave, blocos);
  };

  const resultado: ResultadoAjuste = {
    tarefasRealocadas: 0,
    tarefasSemVaga: 0,
    detalhes: [],
  };

  for (const tarefa of tarefasOrdenadas) {
    const peso = PESO_PRIORIDADE[(tarefa.prioridade as Prioridade) ?? "NORMAL"];

    // Duração: usa duracaoEstimadaEmMin, ou calcula pela diferença, ou fallback 60min
    let duracaoEmMin = tarefa.duracaoEstimadaEmMin ?? 60;
    if (
      !tarefa.duracaoEstimadaEmMin &&
      tarefa.inicioPrevisto &&
      tarefa.fimPrevisto
    ) {
      const diff = DateTime.fromJSDate(tarefa.fimPrevisto).diff(
        DateTime.fromJSDate(tarefa.inicioPrevisto),
        "minutes",
      ).minutes;
      if (diff > 0) duracaoEmMin = diff;
    }

    // Limite máximo: deadline ou MAX_DIAS_FUTURO
    const temDeadline =
      tarefa.fimPrevisto &&
      tarefa.fimPrevisto.toDateString() !== tarefa.criadaEm.toDateString();

    const limiteData = temDeadline
      ? DateTime.fromJSDate(tarefa.fimPrevisto!).toUTC().startOf("day")
      : dataBase.plus({ days: MAX_DIAS_FUTURO }).startOf("day");

    let realocado = false;

    // Começa a busca pelo dia atual (hoje), não pelo amanhã
    for (let offset = 0; offset <= MAX_DIAS_FUTURO; offset++) {
      const diaAlvo = dataBase.startOf("day").plus({ days: offset });

      if (diaAlvo > limiteData) break;

      const cargaAtual = await obterCargaDoDia(diaAlvo);

      if (cargaAtual + peso > cargaMaxima) continue; // dia pesado demais

      const blocos = await obterBlocosDoDia(diaAlvo);
      const slot = encontrarSlotNoDia(diaAlvo, duracaoEmMin, blocos);

      if (!slot) continue; // sem horário disponível

      const novoInicio = slot.toJSDate();
      const novoFim = slot.plus({ minutes: duracaoEmMin }).toJSDate();

      await realocarTarefa(tarefa.id, usuarioId, novoInicio, novoFim);

      // Atualiza caches para refletir a nova alocação
      atualizarCache(diaAlvo, peso, {
        inicio: slot,
        fim: slot.plus({ minutes: duracaoEmMin }),
      });

      resultado.tarefasRealocadas++;
      resultado.detalhes.push({
        tarefaId: tarefa.id,
        titulo: tarefa.titulo,
        novoInicio: slot.toISO(),
        novoFim: slot.plus({ minutes: duracaoEmMin }).toISO(),
        motivo: "realocada",
      });

      realocado = true;
      break;
    }

    if (!realocado) {
      resultado.tarefasSemVaga++;
      resultado.detalhes.push({
        tarefaId: tarefa.id,
        titulo: tarefa.titulo,
        novoInicio: null,
        novoFim: null,
        motivo: temDeadline
          ? "sem vaga dentro do deadline"
          : "sem vaga nos próximos 90 dias",
      });
    }
  }

  return resultado;
}
