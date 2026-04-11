import { prisma } from "@/lib/prisma";

// Busca todas as tarefas que possuem tags com os nomes fornecidos
export async function buscarTarefasPorNomeTags(
  usuarioId: string,
  nomeTags: string[]
) {
  return prisma.tarefa.findMany({
    where: {
      usuarioId,
      tags: {
        some: {
          tag: {
            nome: {
              in: nomeTags,
              mode: "insensitive",
            },
          },
        },
      },
    },
    include: {
      tags: {
        include: { tag: true },
      },
      subtarefas: {
        orderBy: { ordem: "asc" },
      },
    },
    orderBy: [{ prioridade: "asc" }, { fimPrevisto: "asc" }],
  });
}

// Busca todos os eventos que possuem tags com os nomes fornecidos
export async function buscarEventosPorNomeTags(
  usuarioId: string,
  nomeTags: string[]
) {
  return prisma.evento.findMany({
    where: {
      usuarioId,
      tags: {
        some: {
          tag: {
            nome: {
              in: nomeTags,
              mode: "insensitive",
            },
          },
        },
      },
    },
    include: {
      tags: {
        include: { tag: true },
      },
    },
    orderBy: [{ inicio: "desc" }],
  });
}
