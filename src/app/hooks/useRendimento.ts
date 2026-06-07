// hook busca as tarefas do período, calcula o rendimento por semana/prioridade/tag
// e devolve os dados prontos para o gráfico
// 

"use client";

import { useEffect, useState } from "react";
import { DateTime } from "luxon";

export type Periodo = "mensal" | "semestral" | "anual";

export interface DadosBarra {
  label: string;       // "Sem 1", "Jan", nome da tag, etc.
  NORMAL: number;      // rendimento 0-100
  BAIXA: number;
  MEDIA: number;
  ALTA: number;
  total: number;       // rendimento geral
}

export interface DadosRendimento {
  barras: DadosBarra[];
  rendimentoGeral: number; // 0-100
  totalTarefas: number;
  tarefasConcluidas: number;
  carregando: boolean;
  erro: string | null;
}

// progresso de 0-1 no contexto de um período específico
function calcularProgressoTarefa(tarefa: any, fimPeriodo?: DateTime): number {
  // Se a tarefa foi concluída, mas após o fim do período, consideramos como não concluída no período
  const concluidaNoPeriodo = tarefa.estaConcluida && (
    !fimPeriodo || !tarefa.concluidaEm || DateTime.fromISO(tarefa.concluidaEm) <= fimPeriodo
  );

  if (concluidaNoPeriodo) return 1;
  if (!tarefa.subtarefas || tarefa.subtarefas.length === 0) return 0;
  const concluidas = tarefa.subtarefas.filter((s: any) => s.estaConcluida).length;
  return concluidas / tarefa.subtarefas.length;
}

// rendimento 0-100 de um grupo de tarefas
function calcularRendimento(tarefas: any[], fimPeriodo?: DateTime): number {
  if (tarefas.length === 0) return 0;
  const soma = tarefas.reduce((acc, t) => acc + calcularProgressoTarefa(t, fimPeriodo), 0);
  return Math.round((soma / tarefas.length) * 100);
}

function agruparPorSemana(tarefas: any[], inicioMes: DateTime): DadosBarra[] {
  const semanas: { label: string; tarefas: any[] }[] = [
    { label: "Sem 1", tarefas: [] },
    { label: "Sem 2", tarefas: [] },
    { label: "Sem 3", tarefas: [] },
    { label: "Sem 4", tarefas: [] },
  ];

  const fimMes = inicioMes.endOf("month");

  for (const t of tarefas) {
    const data = DateTime.fromISO(t.criadaEm);
    if (data.month !== inicioMes.month || data.year !== inicioMes.year) {
      continue;
    }
    const diaDoMes = data.day;
    const idx = Math.min(Math.floor((diaDoMes - 1) / 7), 3);
    semanas[idx].tarefas.push(t);
  }

  return semanas.map((s, idx) => {
    const diaFimSemana = idx === 3 ? fimMes.day : (idx + 1) * 7;
    const fimPeriodoSemana = inicioMes.set({ day: diaFimSemana }).endOf("day");

    return {
      label: s.label,
      NORMAL: calcularRendimento(s.tarefas.filter((t) => !t.prioridade || t.prioridade === "NORMAL"), fimPeriodoSemana),
      BAIXA: calcularRendimento(s.tarefas.filter((t) => t.prioridade === "BAIXA"), fimPeriodoSemana),
      MEDIA: calcularRendimento(s.tarefas.filter((t) => t.prioridade === "MEDIA"), fimPeriodoSemana),
      ALTA: calcularRendimento(s.tarefas.filter((t) => t.prioridade === "ALTA"), fimPeriodoSemana),
      total: calcularRendimento(s.tarefas, fimPeriodoSemana),
    };
  });
}

interface MesFiltro {
  label: string;
  month: number;
  year: number;
  fimPeriodo: DateTime;
}

// Agrupa tarefas por mês (para semestral/anual)
function agruparPorMes(tarefas: any[], meses: MesFiltro[]): DadosBarra[] {
  return meses.map((m) => {
    const doMes = tarefas.filter((t) => {
      const data = DateTime.fromISO(t.criadaEm);
      return data.month === m.month && data.year === m.year;
    });
    return {
      label: m.label,
      NORMAL: calcularRendimento(doMes.filter((t) => !t.prioridade || t.prioridade === "NORMAL"), m.fimPeriodo),
      BAIXA: calcularRendimento(doMes.filter((t) => t.prioridade === "BAIXA"), m.fimPeriodo),
      MEDIA: calcularRendimento(doMes.filter((t) => t.prioridade === "MEDIA"), m.fimPeriodo),
      ALTA: calcularRendimento(doMes.filter((t) => t.prioridade === "ALTA"), m.fimPeriodo),
      total: calcularRendimento(doMes, m.fimPeriodo),
    };
  });
}

function agruparPorTag(tarefas: any[], fimPeriodoGeral: DateTime): DadosBarra[] {
  const mapaTag = new Map<string, any[]>();

  for (const t of tarefas) {
    const tags: any[] = t.tags ?? [];
    if (tags.length === 0) {
      const key = "Sem tag";
      if (!mapaTag.has(key)) mapaTag.set(key, []);
      mapaTag.get(key)!.push(t);
    } else {
      for (const itemTag of tags) {
        const nome = itemTag.tag?.nome ?? itemTag.nome ?? "Tag";
        if (!mapaTag.has(nome)) mapaTag.set(nome, []);
        mapaTag.get(nome)!.push(t);
      }
    }
  }

  return Array.from(mapaTag.entries()).map(([label, ts]) => ({
    label,
    NORMAL: calcularRendimento(ts.filter((t) => !t.prioridade || t.prioridade === "NORMAL"), fimPeriodoGeral),
    BAIXA: calcularRendimento(ts.filter((t) => t.prioridade === "BAIXA"), fimPeriodoGeral),
    MEDIA: calcularRendimento(ts.filter((t) => t.prioridade === "MEDIA"), fimPeriodoGeral),
    ALTA: calcularRendimento(ts.filter((t) => t.prioridade === "ALTA"), fimPeriodoGeral),
    total: calcularRendimento(ts, fimPeriodoGeral),
  }));
}

export function useRendimento(periodo: Periodo, filtroTag: boolean) {
  const [dados, setDados] = useState<DadosRendimento>({
    barras: [],
    rendimentoGeral: 0,
    totalTarefas: 0,
    tarefasConcluidas: 0,
    carregando: true,
    erro: null,
  });

  useEffect(() => {
    async function buscar() {
      setDados((d) => ({ ...d, carregando: true, erro: null }));

      try {
        // Define o intervalo de busca com base no período
        const agora = DateTime.now();
        let inicio: DateTime;

        if (periodo === "mensal") inicio = agora.startOf("month");
        else if (periodo === "semestral") inicio = agora.minus({ months: 5 }).startOf("month"); // 6 meses incluindo o atual
        else inicio = agora.minus({ months: 11 }).startOf("month"); // 12 meses incluindo o atual

        const startStr = inicio.toISODate();
        const endStr = agora.toISODate();
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

        // Busca com paginação simples (limit alto)
        const res = await fetch(
          `/api/tarefas?start=${startStr}&end=${endStr}&tz=${encodeURIComponent(tz)}&limit=500`,
        );

        if (!res.ok) throw new Error("Falha ao buscar tarefas");

        const json = await res.json();
        // Aceita tanto array direto quanto { data: [] }
        const tarefas: any[] = Array.isArray(json) ? json : (json.data ?? json.tarefas ?? []);

        // Métricas gerais
        const totalTarefas = tarefas.length;
        const tarefasConcluidas = tarefas.filter((t) => {
          return t.estaConcluida && (!t.concluidaEm || DateTime.fromISO(t.concluidaEm) <= agora);
        }).length;
        const rendimentoGeral = calcularRendimento(tarefas, agora);

        // Calcula as barras conforme o modo ativo
        let barras: DadosBarra[];

        if (filtroTag) {
          barras = agruparPorTag(tarefas, agora);
        } else if (periodo === "mensal") {
          barras = agruparPorSemana(tarefas, inicio);
        } else {
          const NOME_MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
          const meses: MesFiltro[] = [];
          let curr = inicio;
          while (curr <= agora || curr.hasSame(agora, "month")) {
            meses.push({
              label: `${NOME_MESES[curr.month - 1]}/${curr.toFormat("yy")}`,
              month: curr.month,
              year: curr.year,
              fimPeriodo: curr.endOf("month") <= agora ? curr.endOf("month") : agora,
            });
            curr = curr.plus({ months: 1 });
          }
          barras = agruparPorMes(tarefas, meses);
        }

        setDados({ barras, rendimentoGeral, totalTarefas, tarefasConcluidas, carregando: false, erro: null });
      } catch (err) {
        setDados((d) => ({
          ...d,
          carregando: false,
          erro: err instanceof Error ? err.message : "Erro desconhecido",
        }));
      }
    }

    buscar();
  }, [periodo, filtroTag]);

  return dados;
}