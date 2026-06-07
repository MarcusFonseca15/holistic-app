"use client";

import { useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { useRendimento, type Periodo } from "@/app/hooks/useRendimento";
import styles from "./GraficoRendimento.module.scss";

const CORES = {
  NORMAL: "#94a3b8",
  BAIXA:  "#60a5fa",
  MEDIA:  "#f59e0b",
  ALTA:   "#ef4444",
  total:  "#7c6aff",
};

export default function GraficoRendimento() {
  const [periodo, setPeriodo] = useState<Periodo>("mensal");
  const [filtroTag, setFiltroTag] = useState(false);
  const [mostrarPorPrioridade, setMostrarPorPrioridade] = useState(false);

  const { barras, rendimentoGeral, totalTarefas, tarefasConcluidas, carregando, erro } =
    useRendimento(periodo, filtroTag);

  return (
    <div className={styles.container}>
      {/* Cabeçalho com métricas */}
      <div className={styles.header}>
        <div className={styles.metrica}>
          <span className={styles.metricaValor}>{rendimentoGeral}%</span>
          <span className={styles.metricaLabel}>Rendimento geral</span>
        </div>
        <div className={styles.metrica}>
          <span className={styles.metricaValor}>{tarefasConcluidas}</span>
          <span className={styles.metricaLabel}>Concluídas</span>
        </div>
        <div className={styles.metrica}>
          <span className={styles.metricaValor}>{totalTarefas}</span>
          <span className={styles.metricaLabel}>Total no período</span>
        </div>
      </div>

      {/* Controles */}
      <div className={styles.controles}>
        {/* Período */}
        <div className={styles.grupo}>
          {(["mensal", "semestral", "anual"] as Periodo[]).map((p) => (
            <button
              key={p}
              className={`${styles.btn} ${periodo === p ? styles.ativo : ""}`}
              onClick={() => setPeriodo(p)}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>

        {/* Filtros */}
        <div className={styles.grupo}>
          <button
            className={`${styles.btn} ${filtroTag ? styles.ativo : ""}`}
            onClick={() => setFiltroTag((v) => !v)}
          >
            🏷️ Por tag
          </button>
          <button
            className={`${styles.btn} ${mostrarPorPrioridade ? styles.ativo : ""}`}
            onClick={() => setMostrarPorPrioridade((v) => !v)}
          >
            Por prioridade
          </button>
        </div>
      </div>

      {/* Gráfico */}
      <div className={styles.grafico}>
        {carregando && <p className={styles.info}>Carregando dados…</p>}
        {erro && <p className={styles.erro}>{erro}</p>}

        {!carregando && !erro && barras.length === 0 && (
          <p className={styles.info}>Nenhuma tarefa encontrada no período.</p>
        )}

        {!carregando && !erro && barras.length > 0 && (
          <ResponsiveContainer width="100%" height={360}>
            <BarChart
              data={barras}
              layout={filtroTag ? "vertical" : "horizontal"}
              margin={{ top: 8, right: 24, left: filtroTag ? 90 : 8, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2030" />

              {filtroTag ? (
                <>
                  <YAxis dataKey="label" type="category" width={85} tick={{ fill: "#94a3b8", fontSize: 12 }} />
                  <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                </>
              ) : (
                <>
                  <XAxis dataKey="label" tick={{ fill: "#94a3b8", fontSize: 12 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                </>
              )}

              <Tooltip
                formatter={(value: number) => [`${value}%`, undefined]}
                contentStyle={{ background: "#18181d", border: "1px solid #2a2a35", borderRadius: 8, fontSize: 12 }}
                labelStyle={{ color: "#e8e8f0" }}
              />
              <Legend wrapperStyle={{ fontSize: 12, color: "#94a3b8" }} />

              {mostrarPorPrioridade ? (
                <>
                  <Bar dataKey="NORMAL" name="Normal"  fill={CORES.NORMAL} radius={[4,4,0,0]} maxBarSize={28} />
                  <Bar dataKey="BAIXA"  name="Baixa"   fill={CORES.BAIXA}  radius={[4,4,0,0]} maxBarSize={28} />
                  <Bar dataKey="MEDIA"  name="Média"   fill={CORES.MEDIA}  radius={[4,4,0,0]} maxBarSize={28} />
                  <Bar dataKey="ALTA"   name="Alta"    fill={CORES.ALTA}   radius={[4,4,0,0]} maxBarSize={28} />
                </>
              ) : (
                <Bar dataKey="total" name="Rendimento" fill={CORES.total} radius={[4,4,0,0]} maxBarSize={40} />
              )}
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}