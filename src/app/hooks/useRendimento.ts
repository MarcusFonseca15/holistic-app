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

// progresso de 0-1
function calcularProgressoTarefa(tarefa: any): number {
  if (tarefa.estaConcluida) return 1;
  if (!tarefa.subtarefas || tarefa.subtarefas.length === 0) return 0;
  const concluidas = tarefa.subtarefas.filter((s: any) => s.estaConcluida).length;
  return concluidas / tarefa.subtarefas.length;
}

// rendimento 0-100 de um grupo de tarefas
function calcularRendimento(tarefas: any[]): number {
  if (tarefas.length === 0) return 0;
  const soma = tarefas.reduce((acc, t) => acc + calcularProgressoTarefa(t), 0);
  return Math.round((soma / tarefas.length) * 100);
}

function agruparPorSemana(tarefas: any[], inicioMes: DateTime): DadosBarra[] {
  const semanas: { label: string; tarefas: any[] }[] = [
    { label: "Sem 1", tarefas: [] },
    { label: "Sem 2", tarefas: [] },
    { label: "Sem 3", tarefas: [] },
    { label: "Sem 4", tarefas: [] },
  ];

  for (const t of tarefas) {
    const data = DateTime.fromISO(t.criadaEm);
    const diaDoMes = data.day;
    const idx = Math.min(Math.floor((diaDoMes - 1) / 7), 3);
    semanas[idx].tarefas.push(t);
  }

  return semanas.map((s) => ({
    label: s.label,
    NORMAL: calcularRendimento(s.tarefas.filter((t) => !t.prioridade || t.prioridade === "NORMAL")),
    BAIXA: calcularRendimento(s.tarefas.filter((t) => t.prioridade === "BAIXA")),
    MEDIA: calcularRendimento(s.tarefas.filter((t) => t.prioridade === "MEDIA")),
    ALTA: calcularRendimento(s.tarefas.filter((t) => t.prioridade === "ALTA")),
    total: calcularRendimento(s.tarefas),
  }));
}

// Agrupa tarefas por mês (para semestral/anual)
function agruparPorMes(tarefas: any[], meses: string[]): DadosBarra[] {
  return meses.map((label, idx) => {
    const doMes = tarefas.filter((t) => {
      const data = DateTime.fromISO(t.criadaEm);
      return data.month === idx + 1;
    });
    return {
      label,
      NORMAL: calcularRendimento(doMes.filter((t) => !t.prioridade || t.prioridade === "NORMAL")),
      BAIXA: calcularRendimento(doMes.filter((t) => t.prioridade === "BAIXA")),
      MEDIA: calcularRendimento(doMes.filter((t) => t.prioridade === "MEDIA")),
      ALTA: calcularRendimento(doMes.filter((t) => t.prioridade === "ALTA")),
      total: calcularRendimento(doMes),
    };
  });
}

function agruparPorTag(tarefas: any[]): DadosBarra[] {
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
    NORMAL: calcularRendimento(ts.filter((t) => !t.prioridade || t.prioridade === "NORMAL")),
    BAIXA: calcularRendimento(ts.filter((t) => t.prioridade === "BAIXA")),
    MEDIA: calcularRendimento(ts.filter((t) => t.prioridade === "MEDIA")),
    ALTA: calcularRendimento(ts.filter((t) => t.prioridade === "ALTA")),
    total: calcularRendimento(ts),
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
        else if (periodo === "semestral") inicio = agora.minus({ months: 6 }).startOf("month");
        else inicio = agora.minus({ months: 12 }).startOf("month");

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
        const tarefasConcluidas = tarefas.filter((t) => t.estaConcluida).length;
        const rendimentoGeral = calcularRendimento(tarefas);

        // Calcula as barras conforme o modo ativo
        let barras: DadosBarra[];

        if (filtroTag) {
          barras = agruparPorTag(tarefas);
        } else if (periodo === "mensal") {
          barras = agruparPorSemana(tarefas, inicio);
        } else {
          const meses =
            periodo === "semestral"
              ? ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun"].slice(inicio.month - 1)
              : ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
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