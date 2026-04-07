import { z } from "zod";

export const CriarTagSchema = z.object({
  nome: z.string().min(1, "Nome é obrigatório").max(50, "Nome deve ter no máximo 50 caracteres"),
  cor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Cor deve ser um código hexadecimal válido (ex: #FF0000)"),
});

export const AtualizarTagSchema = z.object({
  nome: z.string().min(1, "Nome é obrigatório").max(50, "Nome deve ter no máximo 50 caracteres").optional(),
  cor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Cor deve ser um código hexadecimal válido (ex: #FF0000)").optional(),
});

export type CriarTagDTO = z.infer<typeof CriarTagSchema>;
export type AtualizarTagDTO = z.infer<typeof AtualizarTagSchema>;
