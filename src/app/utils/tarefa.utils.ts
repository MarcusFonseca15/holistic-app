export type StatusTarefa = "PENDENTE" | "EM_ANDAMENTO" | "CONCLUIDA";

interface Subtarefa {
  estaConcluida: boolean;
}

//Retorna 0 se não houver subtarefas (progresso indefinido)
export function calcularProgresso(subtarefas: Subtarefa[]): number {
  if (!subtarefas.length) return 0;
  const concluidas = subtarefas.filter((s) => s.estaConcluida).length;
  return Math.round((concluidas / subtarefas.length) * 100);
}

/*Regras:
 * - Sem subtarefas → mantém o status atual (não altera automaticamente)
 * - Nenhuma concluída → PENDENTE
 * - Alguma concluída, mas não todas → EM_ANDAMENTO
 * - Todas concluídas → CONCLUIDA
 * */
export function calcularStatusPorSubtarefas(
  subtarefas: Subtarefa[],
  statusAtual: StatusTarefa,
): StatusTarefa {
  if (!subtarefas.length) return statusAtual;

  const total = subtarefas.length;
  const concluidas = subtarefas.filter((s) => s.estaConcluida).length;

  if (concluidas === 0) return "PENDENTE";
  if (concluidas === total) return "CONCLUIDA";
  return "EM_ANDAMENTO";
}

/**
 * Interpreta se `fimPrevisto` representa um deadline real ou apenas
 * um horário pretendido dentro do mesmo dia
 *
 * Regra:
 * - fimPrevisto em dia DIFERENTE do criadaEm → é deadline
 * - fimPrevisto no MESMO dia do criadaEm → não deadline
 */
export function eDeadline(
  fimPrevisto: Date | null | undefined,
  criadaEm: Date,
): boolean {
  //já que data é opcional
  if (!fimPrevisto) return false;

  const diaFim = fimPrevisto.toDateString();
  const diaCriacao = criadaEm.toDateString();

  return diaFim !== diaCriacao;
}

export function tarefaEstaAtrasada(
  fimPrevisto: Date | null | undefined,
  criadaEm: Date,
  estaConcluida: boolean,
): boolean {
  if (estaConcluida) return false;
  if (!eDeadline(fimPrevisto, criadaEm)) return false;
  return fimPrevisto! < new Date();
}

//Tarefa flutuante (NORMAL) aparecer na lista
export function eTarefaFlutuante(
  prioridade: string | null | undefined,
): boolean {
  return !prioridade || prioridade === "NORMAL";
}
