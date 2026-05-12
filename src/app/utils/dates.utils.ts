export function validarDatas(
  inicio: Date | null | undefined,
  fim: Date | null | undefined,
) {
  if (inicio && fim && fim < inicio) {
    throw new Error("A data de fim não pode ser anterior à data de início.");
  }
  if (inicio && !fim) {
    throw new Error(
      "Tarefas com data de início devem ter uma data de fim prevista.",
    );
  }
}

//Retorna o último instante do dia de uma data (23:59:59.999 no horário local).
// Usado quando o usuário informa só dataInicio e não especifica dataFim.

export function fimDoDia(data: Date): Date {
  const fim = new Date(data);
  fim.setHours(23, 59, 59, 999);
  return fim;
}

//Verifica se duas datas estão no mesmo dia calendário.
export function mesmoDia(a: Date, b: Date): boolean {
  return a.toDateString() === b.toDateString();
}

export type DiaSemanaIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const NOME_DIA: Record<DiaSemanaIndex, string> = {
  0: "Dom",
  1: "Seg",
  2: "Ter",
  3: "Qua",
  4: "Qui",
  5: "Sex",
  6: "Sáb",
};

// ── Algoritmo de Zeller (pode ser usado para cálculo puro, mas não é necessário para o mapeamento padrão JS) ───────────────────────

/**
 * Calcula o dia da semana pelo algoritmo de Zeller (calendário Gregoriano).
 * Retorna o índice nativo: 0=Sábado, 1=Domingo, ..., 6=Sexta.
 */
export function zellerDiaSemana(
  dia: number,
  mes: number,
  ano: number,
): DiaSemanaIndex {
  // Ajuste para meses de Janeiro e Fevereiro
  if (mes < 3) {
    mes += 12;
    ano -= 1;
  }

  const q = dia;
  const m = mes;
  const K = ano % 100;  // dois últimos dígitos do ano
  const J = Math.floor(ano / 100); //século

  // Fórmula de Zeller
  const h =
    (q +
      Math.floor((13 * (m + 1)) / 5) +
      K +
      Math.floor(K / 4) +
      Math.floor(J / 4) -
      2 * J) %
    7;

  // Garante que o resultado seja um índice positivo entre 0 e 6
  return (((h % 7) + 7) % 7) as DiaSemanaIndex;
}

//Retorna o índice do dia da semana (0-6) a partir de um Date UTC

export function diaSemanaDeDate(data: Date): DiaSemanaIndex {
  return data.getUTCDay() as DiaSemanaIndex;
}

export function diaSemanaLocalDeDate(data: Date): DiaSemanaIndex {
  return data.getDay() as DiaSemanaIndex;
}

export function nomeDiaSemanaDeDate(data: Date): string {
  return NOME_DIA[diaSemanaDeDate(data)];
}

export function extrairHoraLocal(data: Date): string {
  const h = String(data.getHours()).padStart(2, "0");
  const m = String(data.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

// ── Outras utilidades de data ─────────────────────────

export function fimDoDiaUTC(data: Date): Date {
  const fim = new Date(data);
  fim.setUTCHours(23, 59, 59, 999);
  return fim;
}

export function mesmoDiaUTC(a: Date, b: Date): boolean {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

export function extrairHoraUTC(data: Date): string {
  const h = String(data.getUTCHours()).padStart(2, "0");
  const m = String(data.getUTCMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}