"use client";
import { useSyncEngine } from "@/app/hooks/useSyncEngine";
export function SyncProvider({ children }: { children: React.ReactNode }) {
  const { status } = useSyncEngine();
  return <>{children}</>;
}
