import { create } from "zustand";

interface SyncState {
  syncing: boolean;
  online: boolean;
  lastSyncedAt: string | null;
  lastError: string | null;
  pendingCount: number;
  conflictCount: number;
  /** Incrementado a cada escrita local ou pull — hooks de leitura dependem
   * dele na queryKey para "reagir" a mudanças no SQLite sem um live-query. */
  dataVersion: number;
  setSyncing: (syncing: boolean) => void;
  setOnline: (online: boolean) => void;
  setLastSynced: (iso: string) => void;
  setError: (message: string | null) => void;
  setCounts: (pending: number, conflicts: number) => void;
  bumpDataVersion: () => void;
}

export const useSyncStore = create<SyncState>((set) => ({
  syncing: false,
  online: true,
  lastSyncedAt: null,
  lastError: null,
  pendingCount: 0,
  conflictCount: 0,
  dataVersion: 0,
  setSyncing: (syncing) => set({ syncing }),
  setOnline: (online) => set({ online }),
  setLastSynced: (iso) => set({ lastSyncedAt: iso }),
  setError: (message) => set({ lastError: message }),
  setCounts: (pending, conflicts) => set({ pendingCount: pending, conflictCount: conflicts }),
  bumpDataVersion: () => set((state) => ({ dataVersion: state.dataVersion + 1 })),
}));
