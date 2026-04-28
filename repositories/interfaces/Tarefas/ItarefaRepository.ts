/**
 * Contrato do repository de tarefas.
 * O Service depende desta interface — nunca da implementação direta.
 * Isso permite trocar SQLite ↔ PostgreSQL sem alterar nenhuma regra de negócio.
 */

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
  subtarefas: SubtarefaBase[];
}

export interface SubtarefaBase {
  id: string;
  tarefaId: string;
  titulo: string;
  estaConcluida: boolean;
  ordem: number;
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
  subtarefas?: Array<{ titulo: string; ordem?: number }>;
}

export interface AtualizarTarefaInput extends Partial<CriarTarefaInput> {
  status?: string;
  estaConcluida?: boolean;
  concluidaEm?: Date | null;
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
}
