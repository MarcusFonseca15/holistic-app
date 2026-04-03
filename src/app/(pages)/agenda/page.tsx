"use client";

import VerticalMenu from '@/app/components/VerticalMenu/VerticalMenu';

export default function AgendaPage() {
  return (
    <div style={{ display: 'flex' }}>
      <VerticalMenu />
      <div style={{ flex: 1 }}>Conteúdo</div>
    </div>
  );
}