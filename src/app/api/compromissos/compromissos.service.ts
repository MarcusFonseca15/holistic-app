import type { AtualizarCompromissoDTO, CriarCompromissoDTO } from "./compromissos.dto";
import {
  atualizarCompromisso as atualizarRepo,
  buscarCompromissoPorId,
  buscarTodosCompromissos,
  criarCompromissos,
  deletarCompromissoPorId,
} from "./compromissos.repository";

export async function listarCompromissos(usuarioId: string) {
  return buscarTodosCompromissos(usuarioId);
}

/**
 * Cria um ou mais blocos para o mesmo compromisso.
 * Valida colisão: nenhum bloco pode sobrepor horário de outro compromisso
 * existente no mesmo diaSemana do usuário.
 */
export async function cadastrarCompromisso(
  dados: CriarCompromissoDTO,
  usuarioId: string,
) {
  const existentes = await buscarTodosCompromissos(usuarioId);

  for (const bloco of dados.blocos) {
    const conflito = existentes.find(
      (c) =>
        c.diaSemana === bloco.diaSemana &&
        bloco.horaInicio < c.horaFim &&
        bloco.horaFim > c.horaInicio,
    );

    if (conflito) {
      throw new Error(
        `Conflito de horário em ${bloco.diaSemana} ${bloco.horaInicio}–${bloco.horaFim} com "${conflito.titulo}"`,
      );
    }
  }

  return criarCompromissos(
    dados.titulo,
    dados.descricao,
    dados.tipo,
    dados.blocos,
    usuarioId,
  );
}

/**
 * Atualiza um compromisso individual (editado um por vez na grade).
 * Valida colisão se horaInicio/horaFim/diaSemana foram alterados.
 */
export async function editarCompromisso(
  id: string,
  usuarioId: string,
  dados: AtualizarCompromissoDTO,
) {
  const compromisso = await buscarCompromissoPorId(id, usuarioId);
  if (!compromisso) throw new Error("Compromisso não encontrado.");

  const novaHoraInicio = dados.horaInicio ?? compromisso.horaInicio;
  const novaHoraFim = dados.horaFim ?? compromisso.horaFim;
  const novoDia = dados.diaSemana ?? compromisso.diaSemana;

  if (novaHoraFim <= novaHoraInicio) {
    throw new Error("horaFim deve ser posterior a horaInicio.");
  }

  // Verifica colisão com outros compromissos (exclui o próprio)
  const existentes = await buscarTodosCompromissos(usuarioId);
  const conflito = existentes.find(
    (c) =>
      c.id !== id &&
      c.diaSemana === novoDia &&
      novaHoraInicio < c.horaFim &&
      novaHoraFim > c.horaInicio,
  );

  if (conflito) {
    throw new Error(
      `Conflito de horário com "${conflito.titulo}" (${conflito.horaInicio}–${conflito.horaFim})`,
    );
  }

  return atualizarRepo(id, usuarioId, dados);
}

export async function removerCompromisso(id: string, usuarioId: string) {
  const compromisso = await buscarCompromissoPorId(id, usuarioId);
  if (!compromisso) throw new Error("Compromisso não encontrado.");
  return deletarCompromissoPorId(id, usuarioId);
}