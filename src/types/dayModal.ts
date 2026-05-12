export type Tarefa = {
  id: string;
  titulo: string;
  descricao: string | null;
  inicioPrevisto: Date | null;
  fimPrevisto: Date | null;
  duracaoEstimadaEmMin: number | null;
  prioridade: "NORMAL" | "BAIXA" | "MEDIA" | "ALTA" | null;
  status: "PENDENTE" | "EM_ANDAMENTO" | "CONCLUIDA";
  ajusteAutomatico: boolean;
  eRotina: boolean;
  frequencia: "NENHUMA" | "DIARIA" | "SEMANAL" | "MENSAL" | "ANUAL" | null;
  estaConcluida: boolean;
  criadaEm: Date;
  concluidaEm: Date | null;
  subtarefas?: Subtarefa[];
};

export type Subtarefa = {
  id: string;
  titulo: string;
  estaConcluida: boolean;
  ordem: number;
};

export type Evento = {
  id: string;
  titulo: string;
  descricao?: string;
  dataInicio: Date;
  dataFim: Date;
  duracaoEstimadaEmMin?: number;
  frequencia?: "NENHUMA" | "DIARIA" | "SEMANAL" | "MENSAL" | "ANUAL";
  eRotina: boolean;
  local?: string;
};

export type DayModalState = {
  tarefas: Tarefa[];
  eventos: Evento[];
  loading: boolean;
  error: string | null;
};

export type ConfirmationModalType = "delete" | "finalize" | null;