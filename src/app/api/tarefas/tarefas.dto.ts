import { z } from "zod";


//SUBTAREFAS

export const SubtarefaSchema = z.object({
  id: z.string().cuid(),
  titulo: z.string().min(1),
  estaConcluida: z.boolean(),
  ordem: z.number().int(),
});

export const CriarSubtarefaSchema = z.object({
  titulo: z.string().min(1, "O título da subtarefa é obrigatório"),
  ordem: z.number().int().optional(),
});

// Usada no PUT de tarefa para sincronizar lista (itens com id = existentes, sem id = novos)
export const SincronizarSubtarefaSchema = z.object({
  id: z.string().cuid().optional(), // ausente = nova subtarefa
  titulo: z.string().min(1),
  ordem: z.number().int().optional(),
});

//TAREFAS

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
  subtarefas: z.array(SubtarefaSchema).optional(),
});


const nullableDateOptional = z.preprocess((val) => {
  // normalize "", null -> undefined so .optional() handles it
  if (val === "" || val === null) return undefined;
  return val;
}, z.coerce.date().optional());

export const CriarTarefaSchema = z.object({
  titulo: z.string().min(1, "O título é obrigatório"),
  descricao: z.string().optional(),
  inicioPrevisto: nullableDateOptional,
  fimPrevisto: nullableDateOptional,
  duracaoEstimadaEmMin: z.number().optional(),
  prioridade: z.enum(["NORMAL", "BAIXA", "MEDIA", "ALTA"]).optional(),
  ajusteAutomatico: z.boolean().default(false),
  eRotina: z.boolean().default(false),
  frequencia: z
    .enum(["NENHUMA", "DIARIA", "SEMANAL", "MENSAL", "ANUAL"])
    .optional(),
  subtarefas: z.array(CriarSubtarefaSchema).optional(),
  cor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).nullable().optional(),
});

export const AtualizarTarefaSchema = CriarTarefaSchema.partial().extend({
  status: z.enum(["PENDENTE", "EM_ANDAMENTO", "CONCLUIDA"]).optional(),
  subtarefas: z.array(SincronizarSubtarefaSchema).optional(),
  estaConcluida: z.boolean().optional(),
  concluidaEm: z.coerce.date().nullable().optional(),
});

export const DeletarTarefaSchema = z.object({
  id: z.string().cuid("ID da tarefa inválido"),
});

//Patch individual de subtarefa
export const AtualizarSubtarefaSchema = z.object({
  titulo: z.string().min(1).optional(),
  estaConcluida: z.boolean().optional(),
  ordem: z.number().int().optional(),
});

export type Tarefa = z.infer<typeof TarefaSchema>;
export type CriarTarefaDTO = z.infer<typeof CriarTarefaSchema>;
export type AtualizarTarefaDTO = z.infer<typeof AtualizarTarefaSchema>;
export type DeletarTarefaDTO = z.infer<typeof DeletarTarefaSchema>;
export type SubtarefaDTO = z.infer<typeof SubtarefaSchema>;
export type CriarSubtarefaDTO = z.infer<typeof CriarSubtarefaSchema>;
export type AtualizarSubtarefaDTO = z.infer<typeof AtualizarSubtarefaSchema>;
export type SincronizarSubtarefaDTO = z.infer<
  typeof SincronizarSubtarefaSchema
>;
