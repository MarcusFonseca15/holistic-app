import { z } from "zod";

// Schema para buscar items por nomes de tags
export const BuscarPorTagsSchema = z.object({
  tags: z.array(z.string().min(1)).min(1, "Pelo menos uma tag é obrigatória"),
  tipo: z.enum(["TAREFA", "EVENTO", "AMBOS"]).default("AMBOS"),
});

export type BuscarPorTagsDTO = z.infer<typeof BuscarPorTagsSchema>;

// Schema para criar ItemTag
export const CriarItemTagSchema = z.object({
  tagId: z.string().cuid("ID da tag deve ser válido"),
  tarefaId: z.string().cuid("ID da tarefa deve ser válido").optional(),
  eventoId: z.string().cuid("ID do evento deve ser válido").optional(),
}).refine(
  (data) => data.tarefaId || data.eventoId,
  { message: "Pelo menos tarefaId ou eventoId é obrigatório" }
).refine(
  (data) => !data.tarefaId || !data.eventoId,
  { message: "Não é possível associar a mesma tag tanto a uma tarefa quanto a um evento" }
);

export const ItemTagSchema = z.object({
  id: z.string().cuid(),
  tagId: z.string().cuid(),
  tarefaId: z.string().cuid().nullable(),
  eventoId: z.string().cuid().nullable(),
});

export type CriarItemTagDTO = z.infer<typeof CriarItemTagSchema>;
export type ItemTagDTOType = z.infer<typeof ItemTagSchema>;
