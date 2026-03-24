import { z } from "zod";

export const TarefaSchema = z.object({
  id: z.string().cuid(),
  titulo: z.string().min(1),
  descricao: z.string().nullable(),
  inicioPrevisto: z.coerce.date().nullable(),
  fimPrevisto: z.coerce.date().nullable(),
  duracaoEstimadaEmMin: z.number().nullable(),
  prioridade: z.enum(["NORMAL", "BAIXA", "MEDIA", "ALTA"]).nullable(),
  status: z.enum(["PENDENTE", "EM_ANDAMENTO", "CONCLUIDA"]),
  ajusteAutomatico: z.boolean(),
  eRotina: z.boolean(),
  frequencia: z
    .enum(["NENHUMA", "DIARIA", "SEMANAL", "MENSAL", "ANUAL"])
    .nullable(),
  estaConcluida: z.boolean(),
  criadaEm: z.coerce.date(),
  concluidaEm: z.coerce.date().nullable(),
});

export const CriarTarefaSchema = z.object({
  titulo: z.string().min(1, "O título é obrigatório"),
  descricao: z.string().optional(),
  inicioPrevisto: z.coerce.date().optional(),
  fimPrevisto: z.coerce.date().optional(),
  duracaoEstimadaEmMin: z.number().optional(),
  prioridade: z.enum(["NORMAL", "BAIXA", "MEDIA", "ALTA"]).optional(),
  ajusteAutomatico: z.boolean().default(false),
  eRotina: z.boolean().default(false),
  frequencia: z
    .enum(["NENHUMA", "DIARIA", "SEMANAL", "MENSAL", "ANUAL"])
    .optional(),
});

export type Tarefa = z.infer<typeof TarefaSchema>;
export type CriarTarefaDTO = z.infer<typeof CriarTarefaSchema>;
