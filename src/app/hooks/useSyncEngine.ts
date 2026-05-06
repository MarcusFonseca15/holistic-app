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

import { setModoOffline } from "@/lib/modo-offline"; // ← só o estado, sem banco

export interface SyncStatus {
  online: boolean;
  sincronizando: boolean;
  ultimoSync: Date | null;
  erros: string[];
}

export function useSyncEngine() {
  const [status, setStatus] = useState({
    online: typeof navigator !== "undefined" ? navigator.onLine : true,
    sincronizando: false,
    ultimoSync: null as Date | null,
    erros: [] as string[],
  });

  const sincronizar = useCallback(async () => {
    if (status.sincronizando) return;
    setStatus((s) => ({ ...s, sincronizando: true, erros: [] }));

    try {
      // Importação dinâmica — o sync engine só é carregado no servidor via API
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: {
          "x-offline-mode": status.online ? "false" : "true",
        },
      });
      const resultado = await res.json();

      setStatus((s) => ({
        ...s,
        sincronizando: false,
        ultimoSync: new Date(),
        erros: resultado.erros ?? [],
      }));
    } catch (err) {
      setStatus((s) => ({
        ...s,
        sincronizando: false,
        erros: [err instanceof Error ? err.message : "Erro de rede"],
      }));
    }
  }, [status.sincronizando]);

  useEffect(() => {
    function aoFicarOnline() {
      setModoOffline(false);
      setStatus((s) => ({ ...s, online: true }));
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
