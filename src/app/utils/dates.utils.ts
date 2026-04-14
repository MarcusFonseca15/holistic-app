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
