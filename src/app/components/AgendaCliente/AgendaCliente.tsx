"use client";

import React, { useEffect, useState } from "react";
import { DateTime } from "luxon";
import styles from "./AgendaCliente.module.scss";

type Subtarefa = {
  id: string;
  estaConcluida: boolean;
};

type Tarefa = {
  id: string;
  titulo: string;
  descricao?: string | null;
  prioridade?: "NORMAL" | "BAIXA" | "MEDIA" | "ALTA" | null;
  status: "PENDENTE" | "EM_ANDAMENTO" | "CONCLUIDA";
  estaConcluida: boolean;
  criadaEm: string;
  inicioPrevisto?: string | null;
  fimPrevisto?: string | null;
  concluidaEm?: string | null;
  subtarefas?: Subtarefa[];
};

export default function AgendaClient() {
  const [tz] = useState(() => {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  });

  // initial date: today in client timezone
  const [date, setDate] = useState<string>(() =>
    DateTime.now().setZone(tz).toISODate()
  );

  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(100); 
  const [total, setTotal] = useState<number | null>(null);
  const [q, setQ] = useState<string>("");

  useEffect(() => {
    fetchForDate(date, page, q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchForDate(targetDate: string, pageParam = 1, termo = "") {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("date", targetDate);
      params.set("tz", tz);
      params.set("page", String(pageParam));
      params.set("limit", String(limit));
      if (termo) params.set("q", termo);

      const res = await fetch(`/api/tarefas?${params.toString()}`, {
        method: "GET",
      });
      const json = await res.json();
      if (res.ok) {
        if (json.data) {
          setTarefas(json.data);
          setTotal(json.meta?.total ?? null);
        } else if (Array.isArray(json)) {
          setTarefas(json);
          setTotal(null);
        }
      } else {
        console.error("Erro na API", json);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function changeDateBy(days: number) {
    const dt = DateTime.fromISO(date, { zone: tz }).plus({ days });
    const next = dt.toISODate();
    setDate(next);
    setPage(1);
    fetchForDate(next, 1, q);
  }

  function goToPage(newPage: number) {
    setPage(newPage);
    fetchForDate(date, newPage, q);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function calcProgress(t: Tarefa) {
    const subt = t.subtarefas ?? [];
    if (subt.length > 0) {
      const done = subt.filter((s) => s.estaConcluida).length;
      return Math.round((done / subt.length) * 100);
    }
    // sem subtarefas: 100% apenas se tarefa.estaConcluida === true
    return t.estaConcluida ? 100 : 0;
  }

  return (
    <section>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className={styles.buttonGhost}
            onClick={() => changeDateBy(-1)}
            aria-label="Dia anterior"
          >
            ‹ Anterior
          </button>
          <button
            type="button"
            className={styles.buttonGhost}
            onClick={() => changeDateBy(1)}
            aria-label="Próximo dia"
          >
            Próximo ›
          </button>
        </div>

        <div>
          <strong>{DateTime.fromISO(date, { zone: tz }).toLocaleString(DateTime.DATE_FULL)}</strong>
          <span style={{ marginLeft: 8, color: "#64748b" }}>({tz})</span>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            placeholder="Buscar..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                setPage(1);
                fetchForDate(date, 1, q);
              }
            }}
            style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #e6e9ef" }}
            aria-label="Pesquisar tarefas"
          />
          <button
            type="button"
            className={styles.buttonPrimary}
            onClick={() => { setPage(1); fetchForDate(date, 1, q); }}
            aria-label="Buscar"
          >
            Buscar
          </button>
        </div>
      </div>

      {loading ? (
        <p>Carregando...</p>
      ) : (
        <>
          <ul className={styles.taskList}>
            {tarefas.length === 0 ? (
              <li style={{ padding: 12 }}>Nenhuma tarefa neste dia.</li>
            ) : (
              tarefas.map((t) => {
                const progress = calcProgress(t);
                const subtCount = (t.subtarefas ?? []).length;
                const doneCount = (t.subtarefas ?? []).filter((s) => s.estaConcluida).length;
                return (
                  <li key={t.id} className={styles.taskItem}>
                    <div className={styles.taskTop}>
                      <div>
                        <div className={styles.taskTitle}>{t.titulo}</div>
                        <div className={styles.taskMeta}>{t.descricao}</div>
                      </div>

                      <div className={styles.badges}>
                        <div className={`${styles.badge} ${styles.solid}`}>{t.prioridade ?? "NORMAL"}</div>
                        <div className={`${styles.badge} ${styles.status}`}>{t.status}</div>
                      </div>
                    </div>

                    <div>
                      <div className={styles.progressWrap} aria-hidden>
                        <div
                          className={styles.progressBar}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    <div className={styles.taskFooter}>
                      <div>
                        {subtCount > 0 ? `${doneCount}/${subtCount} subtarefa(s)` : "Sem subtarefas"}
                      </div>
                      <div>{progress}%</div>
                    </div>
                  </li>
                );
              })
            )}
          </ul>

          {/* paginação simples */}
          {total !== null && total > limit && (
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12 }}>
              <div>
                Página {page} — {Math.min((page - 1) * limit + 1, total)}–{Math.min(page * limit, total)} de {total}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className={styles.buttonGhost}
                  onClick={() => goToPage(page - 1)}
                  disabled={page <= 1}
                >
                  Anterior
                </button>

                <button
                  type="button"
                  className={styles.buttonGhost}
                  onClick={() => goToPage(page + 1)}
                  disabled={page * limit >= total}
                >
                  Próxima
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}