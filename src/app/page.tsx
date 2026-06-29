"use client";

import React from "react";

import Header from "./components/Header/Header";

export default function LandingPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        background:
          "radial-gradient(1200px 600px at 10% 10%, #f0f7ff 0%, transparent 10%), linear-gradient(180deg,#ffffff,#f7fbff)",
        color: "#0f1724",
        fontFamily:
          'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial',
      }}
    >
      <Header showAuth={true} showHome={false} />

      {/* Hero / Preview (estático) */}
      <section
        style={{
          padding: "40px 28px",
          flex: 1,
          display: "grid",
          gridTemplateColumns: "1fr 420px",
          gap: 28,
          alignItems: "start",
        }}
      >
        {/* Left: Main hero / overview */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ maxWidth: 680 }}>
            <h1 style={{ margin: 0, fontSize: "var(--font-size-xxl)", lineHeight: 1.05 }}>
              Holistic — Priorize suas tarefas e eventos
            </h1>
            <p style={{ marginTop: 10, color: "#485569", fontSize: "var(--font-size-sm)" }}>
              Visualize um resumo do seu dia, acompanhe progresso e melhore sua
              produtividade.
            </p>

            <div style={{ marginTop: 18, display: "flex", gap: 12 }}>
              <a
                href="/signup"
                style={{
                  padding: "12px 16px",
                  borderRadius: 10,
                  border: "none",
                  background: "linear-gradient(90deg,#4f8ef7,#6cc1ff)",
                  color: "#fff",
                  fontWeight: 700,
                  textDecoration: "none",
                  display: "inline-block",
                }}
              >
                Começar grátis
              </a>
            </div>
          </div>

          {/* Cards resumo: visual estático */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0,1fr))",
              gap: 12,
              maxWidth: 900,
            }}
          >
            <div
              style={{
                padding: 14,
                borderRadius: 12,
                background: "#fff",
                boxShadow: "0 6px 20px rgba(16,24,40,0.04)",
                border: "1px solid rgba(15,23,36,0.03)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 10,
                }}
              >
                <div style={{ fontWeight: 700 }}>Tarefas de hoje</div>
                <div style={{ fontSize: "var(--font-size-xs)", color: "#6b7280" }}>5</div>
              </div>

              <ul
                style={{
                  margin: 0,
                  padding: 0,
                  listStyle: "none",
                  display: "grid",
                  gap: 8,
                }}
              >
                <li
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    opacity: 0.9,
                  }}
                >
                  <div
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: 4,
                      border: "1px solid #d1d5db",
                      background: "#fff",
                    }}
                  />
                  <div style={{ fontSize: "var(--font-size-sm)" }}>Enviar relatório semanal</div>
                </li>
                <li
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    opacity: 0.9,
                  }}
                >
                  <div
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: 4,
                      border: "1px solid #d1d5db",
                      background: "#fff",
                    }}
                  />
                  <div style={{ fontSize: "var(--font-size-sm)" }}>Reunião com time — 14:00</div>
                </li>
                <li
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    opacity: 0.9,
                  }}
                >
                  <div
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: 4,
                      border: "1px solid #d1d5db",
                      background: "#fff",
                    }}
                  />
                  <div style={{ fontSize: "var(--font-size-sm)" }}>Preparar apresentação</div>
                </li>
              </ul>
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 12,
                background: "linear-gradient(180deg,#ffffff,#fbfdff)",
                boxShadow: "0 6px 20px rgba(16,24,40,0.04)",
                border: "1px solid rgba(15,23,36,0.03)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 10,
                }}
              >
                <div style={{ fontWeight: 700 }}>Próximos eventos</div>
                <div style={{ fontSize: "var(--font-size-xs)", color: "#6b7280" }}>2</div>
              </div>

              <div style={{ display: "grid", gap: 10 }}>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 8,
                      background: "#fff",
                      border: "1px solid #eef2ff",
                      display: "grid",
                      placeItems: "center",
                      fontWeight: 700,
                    }}
                  >
                    24
                  </div>
                  <div>
                    <div style={{ fontSize: "var(--font-size-sm)", fontWeight: 600 }}>
                      Sprint Planning
                    </div>
                    <div style={{ fontSize: "var(--font-size-xs)", color: "#6b7280" }}>
                      Seg — 10:00
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 8,
                      background: "#fff",
                      border: "1px solid #ffeecd",
                      display: "grid",
                      placeItems: "center",
                      fontWeight: 700,
                    }}
                  >
                    26
                  </div>
                  <div>
                    <div style={{ fontSize: "var(--font-size-sm)", fontWeight: 600 }}>
                      Demo do Produto
                    </div>
                    <div style={{ fontSize: "var(--font-size-xs)", color: "#6b7280" }}>
                      Qua — 16:00
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 12,
                background: "#fff",
                boxShadow: "0 6px 20px rgba(16,24,40,0.04)",
                border: "1px solid rgba(15,23,36,0.03)",
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: 10 }}>
                Produtividade
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <div
                  style={{
                    width: 80,
                    height: 80,
                    borderRadius: 999,
                    background:
                      "conic-gradient(#6cc1ff 0 65%, #eef2ff 65% 100%)",
                    display: "grid",
                    placeItems: "center",
                    fontWeight: 700,
                  }}
                >
                  65%
                </div>
                <div style={{ color: "#6b7280", fontSize: "var(--font-size-xs)" }}>
                  Média de tarefas concluídas na semana. Meta: 80%.
                </div>
              </div>
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 12,
                background: "#fff",
                boxShadow: "0 6px 20px rgba(16,24,40,0.04)",
                border: "1px solid rgba(15,23,36,0.03)",
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: 10 }}>Foco</div>
              <div style={{ display: "grid", gap: 8 }}>
                <div style={{ fontSize: "var(--font-size-sm)" }}>
                  Tarefa: Preparar apresentação
                </div>
                <div
                  style={{
                    height: 8,
                    borderRadius: 999,
                    background: "#eef2ff",
                  }}
                >
                  <div
                    style={{
                      width: "40%",
                      height: "100%",
                      background: "linear-gradient(90deg,#4f8ef7,#6cc1ff)",
                      borderRadius: 999,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: sidebar preview (estático) */}
        <aside style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div
            style={{
              padding: 16,
              borderRadius: 12,
              background: "linear-gradient(180deg,#ffffff,#fbfdff)",
              boxShadow: "0 10px 30px rgba(16,24,40,0.04)",
              border: "1px solid rgba(15,23,36,0.03)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <div style={{ fontWeight: 700 }}>Adicionar Tarefa</div>
              <div style={{ fontSize: 13, color: "#6b7280" }}>Rápido</div>
            </div>

            <div
              style={{
                width: "94%",
                padding: 10,
                borderRadius: 8,
                border: "1px dashed rgba(15,23,36,0.06)",
                background: "#fbffff",
                color: "#6b7280",
                fontSize: "var(--font-size-xs)",
              }}
            >
              Adicione uma tarefa...
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <a
                href="/signup"
                style={{
                  flex: 1,
                  padding: "8px 10px",
                  borderRadius: 8,
                  border: "none",
                  background: "#10b981",
                  color: "#fff",
                  fontWeight: 700,
                  textAlign: "center",
                  textDecoration: "none",
                }}
              >
                Adicionar
              </a>
              <a
                href="/signup"
                style={{
                  padding: "8px 10px",
                  borderRadius: 8,
                  border: "1px solid rgba(15,23,36,0.06)",
                  background: "transparent",
                  textDecoration: "none",
                  textAlign: "center",
                  color: "#0f1724",
                }}
              >
                Ver tudo
              </a>
            </div>
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 12,
              background: "#fff",
              boxShadow: "0 6px 20px rgba(16,24,40,0.04)",
              border: "1px solid rgba(15,23,36,0.03)",
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 10 }}>
              Resumo semanal
            </div>
            <div style={{ fontSize: "var(--font-size-xs)", color: "#6b7280" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 6,
                }}
              >
                <span>Tarefas concluídas</span>
                <strong>18</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Eventos realizados</span>
                <strong>4</strong>
              </div>
            </div>
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 12,
              background: "linear-gradient(180deg,#ffffff,#fbfdff)",
              boxShadow: "0 6px 20px rgba(16,24,40,0.04)",
              border: "1px solid rgba(15,23,36,0.03)",
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 10 }}>
              Insights rápidos
            </div>
            <ul
              style={{
                margin: 0,
                padding: 0,
                listStyle: "none",
                display: "grid",
                gap: 8,
                color: "#475569",
                fontSize: "var(--font-size-xs)",
              }}
            >
              <li>Você está completando 65% das tarefas planejadas.</li>
              <li>Melhor horário de produtividade: 10h–12h.</li>
              <li>Use tags para priorizar tarefas críticas.</li>
            </ul>
          </div>
        </aside>
      </section>

      {/* Footer */}
      <footer
        style={{
          padding: "18px 28px",
          borderTop: "1px solid rgba(15,23,36,0.04)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: "var(--font-size-xs)",
          color: "#6b7280",
        }}
      >
        <div>© {new Date().getFullYear()} Holistic — Priorize suas ações</div>
        <div style={{ display: "flex", gap: 12 }}>
          <a href="/terms" style={{ color: "#6b7280", textDecoration: "none" }}>
            Termos
          </a>
          <a
            href="/privacy"
            style={{ color: "#6b7280", textDecoration: "none" }}
          >
            Privacidade
          </a>
        </div>
      </footer>
    </main>
  );
}
