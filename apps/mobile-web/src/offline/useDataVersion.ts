import { useSyncStore } from "./syncStore";

/** Inclua no queryKey dos hooks locais para "reagir" a escritas/sync no SQLite. */
export function useDataVersion() {
  return useSyncStore((s) => s.dataVersion);
}
