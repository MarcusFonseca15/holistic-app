import "./styles/globals.css";

import { SyncProvider } from "@/app/components/SyncProvider/SyncProvider";
// src/app/layout.tsx
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-br">
      <body>
        <SyncProvider>{children}</SyncProvider>
      </body>
    </html>
  );
}
