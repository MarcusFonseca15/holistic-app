'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';

export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            // redireciona após o signOut ter sido processado pelo servidor
            router.push('/login');
          },
          onError: (ctx) => {
            // opcional: lidar com erro informado pela lib
            console.error('SignOut error:', ctx?.error);
          },
        },
      });

      // Alguns apps precisam forçar uma atualização do estado de sessão
      // Se você usa authClient.useSession() em outros componentes, chame refetch:
      // const { refetch } = authClient.useSession(); refetch();
      // ou forçar refresh do servidor: router.refresh();
    } catch (err) {
      console.error('Logout failed', err);
      // opcional: mostrar toast/erro ao usuário
    } finally {
      setLoading(false);
    }
  };

  return (
    <button onClick={handleLogout} disabled={loading}>
      {loading ? 'Saindo...' : 'Sair'}
    </button>
  );
}