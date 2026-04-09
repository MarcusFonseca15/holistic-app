'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';
import styles from './LogoutButton.module.scss'; // Corrigido o typo 'sytles' para 'styles'

export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            router.push('/login');
          },
          onError: (ctx) => {
            console.error('SignOut error:', ctx?.error);
            setLoading(false);
          },
        },
      });
    } catch (err) {
      console.error('Logout failed', err);
      setLoading(false);
    }
  };

  return (
    <button 
      className={styles.button} 
      onClick={handleLogout} 
      disabled={loading}
      aria-label="Sair da conta"
    >
      <div className={styles.icon}>
        {loading ? (
          /* Ícone de carregamento simples */
          <svg className={styles.spinner} viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        ) : (
          /* Ícone de Logout padrão */
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M9 21H5C3.89543 21 3 20.1046 3 19V5C3 3.89543 3.89543 3 5 3H9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M16 17L21 12L16 7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M21 12H9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        )}
      </div>
      <span className={styles.label}>
        {loading ? 'Saindo...' : 'Sair'}
      </span>
    </button>
  );
}