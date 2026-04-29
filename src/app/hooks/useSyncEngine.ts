"use client";

/**
 * Hook que monitora conectividade e dispara a sincronização automaticamente
 * quando o dispositivo volta a ter conexão.
 *
 * Uso: colocar em um componente raiz (ex: layout.tsx client-side)
 *
 * <SyncProvider /> — componente wrapper que usa este hook
 */

import { useCallback, useEffect, useState } from "react";

import { setModoOffline } from "@/lib/repository-factory";

export interface SyncStatus {
  online: boolean;
  sincronizando: boolean;
  ultimoSync: Date | null;
  erros: string[];
}

export function useSyncEngine() {
  const [status, setStatus] = useState<SyncStatus>({
    online: typeof navigator !== "undefined" ? navigator.onLine : true,
    sincronizando: false,
    ultimoSync: null,
    erros: [],
  });

  const sincronizar = useCallback(async () => {
    if (status.sincronizando) return;

    setStatus((s) => ({ ...s, sincronizando: true, erros: [] }));

    try {
      // Importação dinâmica para não incluir o sync engine no bundle do browser
      // quando não for necessário
      const { executarSync } =
        await import("../../../repositories/sync/sync-engine");
      const resultado = await executarSync();

      setStatus((s) => ({
        ...s,
        sincronizando: false,
        ultimoSync: new Date(),
        erros: resultado.erros,
      }));

      if (resultado.erros.length > 0) {
        console.warn("[Sync] Erros durante sincronização:", resultado.erros);
      } else {
        console.info(
          `[Sync] Concluído: ${resultado.enviados} enviados, ${resultado.deletados} deletados, ${resultado.conflitos.length} conflitos.`,
        );
      }
    } catch (err) {
      setStatus((s) => ({
        ...s,
        sincronizando: false,
        erros: [err instanceof Error ? err.message : "Erro desconhecido"],
      }));
    }
  }, [status.sincronizando]);

  useEffect(() => {
    function aoFicarOnline() {
      setModoOffline(false);
      setStatus((s) => ({ ...s, online: true }));
      // Dispara sync automaticamente ao reconectar
      sincronizar();
    }

    function aoFicarOffline() {
      setModoOffline(true);
      setStatus((s) => ({ ...s, online: false }));
    }

    window.addEventListener("online", aoFicarOnline);
    window.addEventListener("offline", aoFicarOffline);

    return () => {
      window.removeEventListener("online", aoFicarOnline);
      window.removeEventListener("offline", aoFicarOffline);
    };
  }, [sincronizar]);

  return { status, sincronizar };
}
