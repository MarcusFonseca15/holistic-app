import { z } from "zod";

// Schema para buscar items por nomes de tags
export const BuscarPorTagsSchema = z.object({
  tags: z.array(z.string().min(1)).min(1, "Pelo menos uma tag é obrigatória"),
  tipo: z.enum(["TAREFA", "EVENTO"]).default("TAREFA"),
});

export type BuscarPorTagsDTO = z.infer<typeof BuscarPorTagsSchema>;

// Schema para criar ItemTag
export const CriarItemTagSchema = z
  .object({
    tagId: z.string().cuid("ID da tag deve ser válido"),
    tarefaId: z
      .preprocess((val) => (val === "" || val === null) ? undefined : val, 
        z.string().cuid("ID da tarefa deve ser válido").optional()
      ),
    eventoId: z
      .preprocess((val) => (val === "" || val === null) ? undefined : val,
        z.string().cuid("ID do evento deve ser válido").optional()
      ),
  })
  .refine(
    (data) => data.tarefaId !== undefined || data.eventoId !== undefined,
    { 
      message: "Pelo menos tarefaId ou eventoId é obrigatório",
      path: ["tarefaId"],
    }
  )
  .refine(
    (data) => !(data.tarefaId !== undefined && data.eventoId !== undefined),
    {
      message: "Não é possível associar a mesma tag tanto a uma tarefa quanto a um evento",
      path: ["tarefaId"],
    }
  );

export const ItemTagSchema = z.object({
  id: z.string().cuid(),
  tagId: z.string().cuid(),
  tarefaId: z.string().cuid().nullable(),
  eventoId: z.string().cuid().nullable(),
});

export type CriarItemTagDTO = z.infer<typeof CriarItemTagSchema>;
export type ItemTagDTOType = z.infer<typeof ItemTagSchema>;
