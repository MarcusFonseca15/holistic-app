// src/app/page.tsx
import React from 'react'

export default async function HomePage() {
  const user = { name: 'Teste', email: 'teste@example.com' }

  return (
    <main style={{
      minHeight: '100vh',
      display: 'grid',
      placeItems: 'center',
      padding: 24,
      background: 'linear-gradient(180deg,#f8fafc,#ffffff)'
    }}>
      <div style={{
        width: 'min(980px, 96%)',
        display: 'grid',
        gap: 16
      }}>
        <header style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '18px 20px',
          background: 'white',
          borderRadius: 10,
          boxShadow: '0 6px 18px rgba(0,0,0,0.06)'
        }}>
          <div>
            <h2 style={{ margin: 0 }}>Priorize</h2>
            <p style={{ margin: 0, color: '#666', fontSize: 13 }}>Bem-vindo ao painel</p>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 600 }}>{user.name}</div>
              <div style={{ fontSize: 12, color: '#666' }}>{user.email}</div>
            </div>

            {/* Logout via form POST — altere a action se seu endpoint for diferente */}
            <form method="post" action="/api/auth/sign-out" style={{ margin: 0 }}>
              <button type="submit" style={{
                padding: '8px 12px',
                borderRadius: 8,
                border: '1px solid #e5e7eb',
                background: 'white',
                cursor: 'pointer'
              }}>Sair</button>
            </form>
          </div>
        </header>

        <section style={{
          background: 'white',
          borderRadius: 10,
          padding: 20,
          boxShadow: '0 6px 18px rgba(0,0,0,0.04)'
        }}>
          <h3 style={{ marginTop: 0 }}>Painel</h3>
          <p style={{ color: '#444' }}>
            Esta é a sua página inicial. Aqui você pode mostrar estatísticas, tarefas
            recentes, links rápidos e qualquer outra informação relevante para o usuário.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12, marginTop: 12 }}>
            <div style={{ padding: 12, borderRadius: 8, background: '#f8fafc', minHeight: 80 }}>
              <div style={{ fontSize: 12, color: '#777' }}>Tarefas pendentes</div>
              <div style={{ fontWeight: 700, fontSize: 18 }}>3</div>
            </div>

            <div style={{ padding: 12, borderRadius: 8, background: '#f8fafc', minHeight: 80 }}>
              <div style={{ fontSize: 12, color: '#777' }}>Projetos ativos</div>
              <div style={{ fontWeight: 700, fontSize: 18 }}>1</div>
            </div>

            <div style={{ padding: 12, borderRadius: 8, background: '#f8fafc', minHeight: 80 }}>
              <div style={{ fontSize: 12, color: '#777' }}>Notificações</div>
              <div style={{ fontWeight: 700, fontSize: 18 }}>0</div>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}