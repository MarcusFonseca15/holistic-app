import type { Frequencia } from "@prisma/client";

export interface EventoBase {
  id: string;
  usuarioId: string;
  titulo: string;
  descricao: string | null;
  dataInicio: Date;
  dataFim: Date;
  duracaoEstimadaEmMin: number | null;
  frequencia: string | null; // string para compatibilidade com local (SQLite)
  eRotina: boolean;
  local: string | null;
  cor: string | null;
  criadoEm: Date;
  atualizadoEm?: Date;
  sincronizado?: boolean;
  deletadoEm?: Date | null;
  tags?: any[];
}

export interface CriarEventoInput {
  titulo: string;
  descricao?: string | null;
  dataInicio: Date;
  dataFim: Date;
  duracaoEstimadaEmMin?: number | null;
  frequencia?: string | null;
  eRotina?: boolean;
  local?: string | null;
  cor?: string | null;
}

export type AtualizarEventoInput = Partial<CriarEventoInput>;

export interface ListaEventosPorDataResult {
  eventos: EventoBase[];
  total: number;
  page: number;
  limit: number;
}

export interface IEventoRepository {
  buscarTodos(usuarioId: string, termo?: string): Promise<EventoBase[]>;
  buscarPorId(id: string, usuarioId: string): Promise<EventoBase | null>;
  criar(dados: CriarEventoInput, usuarioId: string): Promise<EventoBase>;
  atualizar(
    id: string,
    usuarioId: string,
    dados: AtualizarEventoInput,
  ): Promise<EventoBase>;
  deletar(id: string, usuarioId: string): Promise<void>;
  listarPorData(
    usuarioId: string,
    startUtc: Date,
    endUtc: Date,
    termo?: string,
    page?: number,
    limit?: number,
  ): Promise<ListaEventosPorDataResult>;
}
