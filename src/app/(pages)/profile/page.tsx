import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

export default async function ProfilePage() {
  const sessao = await auth.api.getSession({ headers: await headers() });

  if (!sessao) {
    return redirect("/login");
  }

  const { name, email } = sessao.user;

  return (
    <main style={{ minHeight: "100vh", padding: "56px 20px 20px" }}>
      <div
        style={{
          maxWidth: 680,
          margin: "0 auto",
          background: "#fff",
          borderRadius: 16,
          boxShadow: "0 10px 30px rgba(15,23,42,0.08)",
          padding: 24,
        }}
      >
        <h1 style={{ marginBottom: 12 }}>Perfil do usuário</h1>
        <p style={{ margin: "0 0 8px", color: "#334155" }}>
          <strong>Nome:</strong> {name ?? "Sem nome cadastrado"}
        </p>
        <p style={{ margin: "0 0 12px", color: "#334155" }}>
          <strong>Email:</strong> {email}
        </p>

        <p style={{ marginTop: 20, color: "#475569" }}>
          Bem vindo, {name ?? "usuário"}! Login confirmado com sessão ativa.
        </p>
      </div>
    </main>
  );
}
