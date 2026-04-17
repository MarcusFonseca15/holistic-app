"use client";

import React, { useEffect, useState, useMemo } from "react";
import { DateTime } from "luxon";
import styles from "./AgendaCliente.module.scss";

type Subtarefa = {
  id: string;
  titulo: string;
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

  const [date, setDate] = useState<string>(() =>
    DateTime.now().setZone(tz).toISODate()
  );

  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const pageSize = 3; // local pagination size
  const [total, setTotal] = useState<number | null>(null);
  const [q, setQ] = useState<string>("");

  useEffect(() => {
    fetchForDate(date, 1, q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchForDate(targetDate: string, _pageParam = 1, termo = "") {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("date", targetDate);
      params.set("tz", tz);
      // request many so we can paginate locally
      params.set("limit", String(1000));
      if (termo) params.set("q", termo);

      const res = await fetch(`/api/tarefas?${params.toString()}`, {
        method: "GET",
      });
      const json = await res.json();
      if (res.ok) {
        const items: Tarefa[] = json.data ?? (Array.isArray(json) ? json : []);
        setTarefas(items);
        setTotal(items.length);
        setPage(1); // reset to first page on new fetch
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
    fetchForDate(next, 1, q);
  }

  function goToPage(newPage: number) {
    if (newPage < 1) return;
    const totalPages = Math.max(1, Math.ceil((total ?? 0) / pageSize));
    if (newPage > totalPages) return;
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function calcProgress(t: Tarefa) {
    const subt = t.subtarefas ?? [];
    if (subt.length > 0) {
      const done = subt.filter((s) => s.estaConcluida).length;
      return Math.round((done / subt.length) * 100);
    }
    return t.estaConcluida ? 100 : 0;
  }

  // Toggle subtarefa entre concluída/pendente
  async function handleToggleSubtarefa(tarefaId: string, subtarefaId: string, estaConcluida: boolean) {
    try {
      const res = await fetch(`/api/subtarefas/${subtarefaId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estaConcluida: !estaConcluida }),
      });

      if (res.ok) {
        // Atualiza localmente
        setTarefas((prev) =>
          prev.map((t) => {
            if (t.id !== tarefaId) return t;
            return {
              ...t,
              subtarefas: (t.subtarefas ?? []).map((s) =>
                s.id === subtarefaId ? { ...s, estaConcluida: !estaConcluida } : s
              ),
            };
          })
        );
      } else {
        const error = await res.json();
        console.error("Erro ao atualizar subtarefa:", error);
      }
    } catch (err) {
      console.error("Erro:", err);
    }
  }

  // Toggle tarefa entre concluída/pendente
  async function handleToggleTarefa(tarefaId: string, estaConcluida: boolean) {
    const tarefa = tarefas.find((t) => t.id === tarefaId);
    if (!tarefa) return;

    // Se tem subtarefas e quer marcar como concluída, valida
    if (!estaConcluida && (tarefa.subtarefas ?? []).length > 0) {
      const pendentes = (tarefa.subtarefas ?? []).filter((s) => !s.estaConcluida);
      if (pendentes.length > 0) {
        alert(`Você tem ${pendentes.length} subtarefa(s) pendente(s). Conclua todas antes.`);
        return;
      }
    }

    try {
      const res = await fetch(`/api/tarefas/${tarefaId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estaConcluida: !estaConcluida,
          status: !estaConcluida ? "CONCLUIDA" : "PENDENTE",
          concluidaEm: !estaConcluida ? new Date() : null,
        }),
      });

      if (res.ok) {
        // Atualiza localmente
        setTarefas((prev) =>
          prev.map((t) =>
            t.id === tarefaId
              ? {
                  ...t,
                  estaConcluida: !estaConcluida,
                  status: !estaConcluida ? "CONCLUIDA" : "PENDENTE",
                  concluidaEm: !estaConcluida ? new Date().toISOString() : null,
                }
              : t
          )
        );
      } else {
        const error = await res.json();
        console.error("Erro ao atualizar tarefa:", error);
      }
    } catch (err) {
      console.error("Erro:", err);
    }
  }

  // filter by search query (case-insensitive)
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return tarefas;
    return tarefas.filter((t) => {
      return (
        t.titulo.toLowerCase().includes(term) ||
        (t.descricao ?? "").toLowerCase().includes(term)
      );
    });
  }, [tarefas, q]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(filtered.length / pageSize));
  }, [filtered.length]);

  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  // render page buttons (windowed)
  const renderPageButtons = () => {
    const pages = [];
    const maxButtons = 5;
    let start = Math.max(1, page - Math.floor(maxButtons / 2));
    let end = start + maxButtons - 1;
    if (end > totalPages) {
      end = totalPages;
      start = Math.max(1, end - maxButtons + 1);
    }
    for (let p = start; p <= end; p++) {
      pages.push(
        <button
          key={p}
          type="button"
          className={`${styles.pageBtn} ${p === page ? "active" : ""}`}
          onClick={() => goToPage(p)}
          aria-current={p === page ? "page" : undefined}
        >
          {p}
        </button>
      );
    }
    return pages;
  };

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

        <div className={styles.dateWrap}>
          <div className={styles.dateLabel}>
            <strong>{DateTime.fromISO(date, { zone: tz }).toLocaleString(DateTime.DATE_FULL)}</strong>
          </div>
          <div className={styles.tzChip} aria-hidden>
            ({tz})
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            placeholder="Buscar..."
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                setPage(1);
              }
            }}
            className={styles.searchInput}
            aria-label="Pesquisar tarefas"
          />
          <button
            type="button"
            className={styles.buttonPrimary}
            onClick={() => { setPage(1); }}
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
            {paged.length === 0 ? (
              <li style={{ padding: 12 }}>Nenhuma tarefa neste dia.</li>
            ) : (
              paged.map((t) => {
                const progress = calcProgress(t);
                const subtCount = (t.subtarefas ?? []).length;
                const doneCount = (t.subtarefas ?? []).filter((s) => s.estaConcluida).length;

                const priorityClass = t.prioridade === "ALTA" ? `${styles.badge} ${styles["priority-high"]}` : `${styles.badge} ${styles.solid}`;

                // status classname: apply status class by raw string
                const statusClass = `${styles.badge} ${styles.status} ${t.status}`;

                return (
                  <li key={t.id} className={styles.taskItem}>
                    <div className={styles.taskTop}>
                      <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                        <button
                          type="button"
                          className={styles.taskCheckButton}
                          onClick={() => handleToggleTarefa(t.id, t.estaConcluida)}
                          title={t.estaConcluida ? "Marcar como pendente" : "Marcar como concluída"}
                          aria-label={t.estaConcluida ? "Marcar como pendente" : "Marcar como concluída"}
                        >
                          {t.estaConcluida ? "✓" : "○"}
                        </button>
                        <div>
                          <div className={styles.taskTitle}>{t.titulo}</div>
                          {t.descricao && <div className={styles.taskMeta}>{t.descricao}</div>}
                        </div>
                      </div>

                      <div className={styles.badges}>
                        <div className={priorityClass}>{t.prioridade ?? "NORMAL"}</div>
                        <div className={statusClass}>{t.status}</div>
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

                    {subtCount > 0 && (
                      <div className={styles.subtarefasContainer}>
                        <ul className={styles.subtarefasList}>
                          {(t.subtarefas ?? []).map((sub) => (
                            <li
                              key={sub.id}
                              className={`${styles.subtarefaItem} ${
                                sub.estaConcluida ? styles.concluida : ""
                              }`}
                              onClick={() => handleToggleSubtarefa(t.id, sub.id, sub.estaConcluida)}
                              style={{ cursor: "pointer" }}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  handleToggleSubtarefa(t.id, sub.id, sub.estaConcluida);
                                }
                              }}
                            >
                              <span className={styles.subtarefaCheckbox}>
                                {sub.estaConcluida ? "✓" : "○"}
                              </span>
                              <span className={styles.subtarefaTitulo}>
                                {sub.titulo}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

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

          {/* pagination (local) */}
          <div className={styles.paginationWrap}>
            <div className={styles.pagination}>
              <button
                type="button"
                className={styles.pageArrow}
                onClick={() => goToPage(page - 1)}
                disabled={page <= 1}
                aria-label="Página anterior"
              >
                ‹
              </button>

              {renderPageButtons()}

              <button
                type="button"
                className={styles.pageArrow}
                onClick={() => goToPage(page + 1)}
                disabled={page >= totalPages}
                aria-label="Próxima página"
              >
                ›
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}