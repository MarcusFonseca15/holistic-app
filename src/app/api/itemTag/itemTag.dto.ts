import { z } from "zod";

// Schema para buscar items por nomes de tags
export const BuscarPorTagsSchema = z.object({
  tags: z.array(z.string().min(1)).min(1, "Pelo menos uma tag é obrigatória"),
  tipo: z.enum(["TAREFA", "EVENTO", "AMBOS"]).default("AMBOS"),
});

export type BuscarPorTagsDTO = z.infer<typeof BuscarPorTagsSchema>;
