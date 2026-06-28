/**
 * Contrato do repository de tarefas.
 * O Service depende desta interface — nunca da implementação direta.
 * Isso permite trocar SQLite ↔ PostgreSQL sem alterar nenhuma regra de negócio.
 */

export interface SubtarefaBase {
  id: string;
  tarefaId: string;
  titulo: string;
  estaConcluida: boolean;
  ordem: number;
}

export interface TarefaBase {
  id: string;
  usuarioId: string;
  titulo: string;
  descricao: string | null;
  inicioPrevisto: Date | null;
  fimPrevisto: Date | null;
  duracaoEstimadaEmMin: number | null;
  prioridade: string | null;
  status: string;
  ajusteAutomatico: boolean;
  eRotina: boolean;
  estaConcluida: boolean;
  concluidaEm: Date | null;
  criadaEm: Date;
  cor: string | null;
  subtarefas: SubtarefaBase[];
  tags?: any[];
}

export interface CriarTarefaInput {
  titulo: string;
  descricao?: string;
  inicioPrevisto?: Date;
  fimPrevisto?: Date;
  duracaoEstimadaEmMin?: number;
  prioridade?: string;
  ajusteAutomatico?: boolean;
  eRotina?: boolean;
  frequencia?: string;
  cor?: string | null;
  subtarefas?: Array<{ titulo: string; ordem?: number }>;
}

export interface AtualizarTarefaInput extends Partial<CriarTarefaInput> {
  status?: string;
  estaConcluida?: boolean;
  concluidaEm?: Date | null;
}

export interface CriarSubtarefaInput {
  titulo: string;
  ordem?: number;
}

export interface AtualizarSubtarefaInput {
  titulo?: string;
  estaConcluida?: boolean;
  ordem?: number;
}

export interface SincronizarSubtarefaInput {
  id?: string;
  titulo: string;
  ordem?: number;
}

export interface ListaTarefasPorDataResult {
  tarefas: TarefaBase[];
  total: number;
  page: number;
  limit: number;
}

export interface ITarefaRepository {
  buscarTodas(usuarioId: string, termo?: string): Promise<TarefaBase[]>;
  buscarPorId(id: string, usuarioId: string): Promise<TarefaBase | null>;
  buscarFlutuantes(usuarioId: string): Promise<TarefaBase[]>;
  buscarAtrasadas(usuarioId: string): Promise<TarefaBase[]>;
  criar(dados: CriarTarefaInput, usuarioId: string): Promise<TarefaBase>;
  atualizar(
    id: string,
    usuarioId: string,
    dados: AtualizarTarefaInput,
  ): Promise<TarefaBase>;
  deletar(id: string, usuarioId: string): Promise<void>;
  listarPorData(
    usuarioId: string,
    startUtc: Date,
    endUtc: Date,
    termo?: string,
    page?: number,
    limit?: number,
  ): Promise<ListaTarefasPorDataResult>;
  listarPorIntervaloCriacao(
    usuarioId: string,
    startUtc: Date,
    endUtc: Date,
    termo?: string,
    page?: number,
    limit?: number,
  ): Promise<ListaTarefasPorDataResult>;
  buscarSubtarefaPorId(id: string): Promise<SubtarefaBase | null>;
  sincronizarSubtarefas(
    tarefaId: string,
    subtarefas: SincronizarSubtarefaInput[],
  ): Promise<void>;
  criarSubtarefaIndividual(
    tarefaId: string,
    dados: CriarSubtarefaInput,
  ): Promise<SubtarefaBase>;
  atualizarSubtarefa(
    id: string,
    dados: AtualizarSubtarefaInput,
  ): Promise<SubtarefaBase>;
  deletarSubtarefa(id: string): Promise<void>;
}
