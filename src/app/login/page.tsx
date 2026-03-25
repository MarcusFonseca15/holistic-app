'use client'
import React, { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const form = new FormData(e.currentTarget)
    const body = {
      email: String(form.get('email') ?? ''),
      password: String(form.get('password') ?? '')
    }

    try {
      const res = await fetch('/api/auth/sign-in/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (res.ok) {
        // opcional: ler resposta se precisar
        router.push('/') // redireciona para home
      } else {
        const data = await res.json().catch(() => null)
        setError(data?.error ?? 'Falha ao entrar')
      }
    } catch (err) {
      console.error(err)
      setError('Erro de rede')
    }
  }

  return (
    <main style={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
      <div style={{ width: 360, padding: 24, boxShadow: '0 6px 18px rgba(0,0,0,0.08)', borderRadius: 8 }}>
        <h1>Entrar</h1>
        <form method="post" onSubmit={handleSubmit} style={{ display: 'grid', gap: 8, marginTop: 12 }}>
          <input name="email" type="email" placeholder="seu@exemplo.com" required style={{ padding: 10, borderRadius: 6 }} />
          <input name="password" type="password" placeholder="Senha" required style={{ padding: 10, borderRadius: 6 }} />
          <button type="submit" style={{ padding: 10, borderRadius: 6 }}>Entrar</button>
        </form>

        {error && <p style={{ color: 'red' }}>{error}</p>}
      </div>
    </main>
  )
}