/**
 * Sync Engine — sincroniza dados do SQLite local para o PostgreSQL na nuvem.
 *
 * Estratégia: Last Write Wins por atualizadoEm.
 * Fluxo:
 *   1. Busca todos os registros locais com sincronizado = false
 *   2. Para cada um, verifica se existe na nuvem e compara timestamps
 *   3. Se local é mais recente (ou não existe na nuvem): envia o local
 *   4. Se nuvem é mais recente: descarta o local e puxa a versão da nuvem
 *   5. Processa soft deletes: deleta na nuvem e remove do local
 *   6. Marca tudo como sincronizado = true
 *
 * Execução: chamado quando a conexão volta (evento online do browser/app)
 * ou manualmente via botão "Sincronizar agora".
 */

import { prisma } from "@/lib/prisma";
import { prismaLocal } from "@/lib/prisma-local";

export interface ResultadoSync {
  enviados: number;
  descartados: number; // locais sobrescritos pela versão da nuvem
  deletados: number;
  conflitos: ConflitoCampo[];
  erros: string[];
}

export interface ConflitoCampo {
  id: string;
  recurso: "tarefa" | "evento" | "subtarefa";
  resolucao: "local_venceu" | "nuvem_venceu";
  atualizadoEmLocal: Date;
  atualizadoEmNuvem: Date;
}

// ── Tarefas ───────────────────────────────────────────────────────────────────

async function sincronizarTarefas(resultado: ResultadoSync): Promise<void> {
  // 1. Busca tarefas não sincronizadas (incluindo soft-deleted)
  const pendentes = await prismaLocal.tarefa.findMany({
    where: { sincronizado: false },
    include: { subtarefas: true },
  });

  for (const local of pendentes) {
    try {
      // 2. Soft delete — propaga deleção para nuvem
      if (local.deletadoEm) {
        await prisma.tarefa
          .deleteMany({ where: { id: local.id } })
          .catch(() => null);
        await prismaLocal.tarefa.delete({ where: { id: local.id } });
        resultado.deletados++;
        continue;
      }

      // 3. Verifica se existe na nuvem
      const nuvem = await prisma.tarefa.findUnique({ where: { id: local.id } });

      if (nuvem) {
        const localMaisRecente =
          local.atualizadoEm >= (nuvem as any).atualizadoEm;

        resultado.conflitos.push({
          id: local.id,
          recurso: "tarefa",
          resolucao: localMaisRecente ? "local_venceu" : "nuvem_venceu",
          atualizadoEmLocal: local.atualizadoEm,
          atualizadoEmNuvem: (nuvem as any).atualizadoEm,
        });

        if (!localMaisRecente) {
          // Nuvem venceu: atualiza local com dados da nuvem
          await prismaLocal.tarefa.update({
            where: { id: local.id },
            data: {
              titulo: nuvem.titulo,
              descricao: nuvem.descricao,
              status: nuvem.status,
              estaConcluida: nuvem.estaConcluida,
              concluidaEm: nuvem.concluidaEm,
              prioridade: nuvem.prioridade,
              fimPrevisto: nuvem.fimPrevisto,
              sincronizado: true,
            },
          });
          resultado.descartados++;
          continue;
        }
      }

      // 4. Local venceu ou não existe na nuvem: upsert na nuvem
      await prisma.tarefa.upsert({
        where: { id: local.id },
        create: {
          id: local.id,
          usuarioId: local.usuarioId,
          titulo: local.titulo,
          descricao: local.descricao,
          inicioPrevisto: local.inicioPrevisto,
          fimPrevisto: local.fimPrevisto,
          duracaoEstimadaEmMin: local.duracaoEstimadaEmMin,
          prioridade: local.prioridade as any,
          status: local.status as any,
          ajusteAutomatico: local.ajusteAutomatico,
          eRotina: local.eRotina,
          frequencia: local.frequencia as any,
          estaConcluida: local.estaConcluida,
          concluidaEm: local.concluidaEm,
          criadaEm: local.criadaEm,
        },
        update: {
          titulo: local.titulo,
          descricao: local.descricao,
          inicioPrevisto: local.inicioPrevisto,
          fimPrevisto: local.fimPrevisto,
          duracaoEstimadaEmMin: local.duracaoEstimadaEmMin,
          prioridade: local.prioridade as any,
          status: local.status as any,
          ajusteAutomatico: local.ajusteAutomatico,
          eRotina: local.eRotina,
          estaConcluida: local.estaConcluida,
          concluidaEm: local.concluidaEm,
        },
      });

      // 5. Sincroniza subtarefas da tarefa
      for (const sub of local.subtarefas) {
        if (sub.deletadoEm) {
          await prisma.subtarefa
            .deleteMany({ where: { id: sub.id } })
            .catch(() => null);
          await prismaLocal.subtarefa.delete({ where: { id: sub.id } });
          resultado.deletados++;
          continue;
        }

        await prisma.subtarefa.upsert({
          where: { id: sub.id },
          create: {
            id: sub.id,
            tarefaId: sub.tarefaId,
            titulo: sub.titulo,
            estaConcluida: sub.estaConcluida,
            ordem: sub.ordem,
          },
          update: {
            titulo: sub.titulo,
            estaConcluida: sub.estaConcluida,
            ordem: sub.ordem,
          },
        });

        await prismaLocal.subtarefa.update({
          where: { id: sub.id },
          data: { sincronizado: true },
        });
      }

      // 6. Marca tarefa como sincronizada no local
      await prismaLocal.tarefa.update({
        where: { id: local.id },
        data: { sincronizado: true },
      });

      resultado.enviados++;
    } catch (err) {
      resultado.erros.push(
        `Tarefa ${local.id}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }
}

// ── Entry point ───────────────────────────────────────────────────────────────

export async function executarSync(): Promise<ResultadoSync> {
  const resultado: ResultadoSync = {
    enviados: 0,
    descartados: 0,
    deletados: 0,
    conflitos: [],
    erros: [],
  };

  await sincronizarTarefas(resultado);
  // futuramente: await sincronizarEventos(resultado);
  // futuramente: await sincronizarTags(resultado);

  return resultado;
}
