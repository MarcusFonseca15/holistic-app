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
