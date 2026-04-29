/**
 * Factory de repositories.
 *
 * O service nunca instancia o repository diretamente.
 * Ele chama obterTarefaRepository() e recebe a implementação correta
 * baseada no ambiente (cloud ou local).
 *
 * Para mudar o comportamento de todo o sistema:
 * - Setar NEXT_PUBLIC_MODO_OFFLINE=true no .env
 * - Ou chamar setModoOffline(true) programaticamente quando a conexão cair
 */

import { TarefaRepositoryCloud } from "../../repositories/cloud/TarefaRepositoryCloud";
import type { ITarefaRepository } from "../../repositories/interfaces/Tarefas/ItarefaRepository";
import { TarefaRepositoryLocal } from "../../repositories/local/TarefaRepositoryLocal";

let _modoOffline = process.env.NEXT_PUBLIC_MODO_OFFLINE === "true";

export function setModoOffline(offline: boolean) {
  _modoOffline = offline;
}

export function estaOffline(): boolean {
  return _modoOffline;
}

export function obterTarefaRepository(): ITarefaRepository {
  return _modoOffline
    ? new TarefaRepositoryLocal()
    : new TarefaRepositoryCloud();
}

// Futuramente, adicionar aqui:
// export function obterEventoRepository(): IEventoRepository { ... }
// export function obterSubtarefaRepository(): ISubtarefaRepository { ... }
