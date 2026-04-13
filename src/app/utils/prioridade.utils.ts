//pesos, ordenação, comparação de prioridades

/**
 * Pesos
 * - NORMAL: 0  → tarefa flutuante, não entra no ajuste automático
 * - BAIXA:  10
 * - MEDIA:  25
 * - ALTA:   50
 *
 * 01 ALTA = 2 MEDIA =  2.5 BAIXA
 */

export type Prioridade = "NORMAL" | "BAIXA" | "MEDIA" | "ALTA";

export const PESO_PRIORIDADE: Record<Prioridade, number> = {
  NORMAL: 0,
  BAIXA: 10,
  MEDIA: 25,
  ALTA: 50,
};

// Útil para ordenação e cálculo de carga do dia
export function obterPeso(prioridade: Prioridade | null | undefined): number {
  if (!prioridade) return PESO_PRIORIDADE.NORMAL;
  return PESO_PRIORIDADE[prioridade];
}

/**
 * Compara duas prioridades para uso em sort
 * Retorna positivo se 'a' é mais prioritária que 'b'.
 * ex. de uso: tarefas.sort((a, b) => compararPrioridade(a.prioridade, b.prioridade))
 */
export function compararPrioridade(
  a: Prioridade | null | undefined,
  b: Prioridade | null | undefined,
): number {
  return obterPeso(b) - obterPeso(a);
}

//Indica se uma tarefa com tal prioridade deve entrar no ajuste automático
export function deveEntrarNoAjuste(
  prioridade: Prioridade | null | undefined,
): boolean {
  return obterPeso(prioridade) > 0;
}

//Usado pelo ajuste automático para saber se um dia está saturado.
export function calcularCargaDoDia(
  tarefas: Array<{ prioridade: Prioridade | null | undefined }>,
): number {
  return tarefas.reduce((soma, t) => soma + obterPeso(t.prioridade), 0);
}

//FUNÇÕES PARA OBSERVAÇÃO DE RENDIMENTO
//Separar por categoria, nivel de prioridade, etc
