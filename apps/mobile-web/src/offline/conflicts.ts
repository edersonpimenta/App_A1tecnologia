import { getDb } from "./db";
import { supabase } from "../lib/supabase";
import type { SyncableTableName } from "./tables";
import { useSyncStore } from "./syncStore";
import { refreshSyncCounts } from "./syncEngine";
import { toSqlValue } from "./offlineStore";

export interface SyncConflict {
  id: string; // = id da linha em outbox
  table_name: SyncableTableName;
  record_id: string;
  local_payload: Record<string, unknown>;
  server_payload: Record<string, unknown>;
  created_at: string;
}

export async function listConflicts(): Promise<SyncConflict[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: string;
    table_name: SyncableTableName;
    record_id: string;
    local_payload: string;
    server_payload: string;
    created_at: string;
  }>(`SELECT * FROM sync_conflicts ORDER BY created_at DESC`);

  return rows.map((row) => ({
    ...row,
    local_payload: JSON.parse(row.local_payload),
    server_payload: JSON.parse(row.server_payload),
  }));
}

async function clearConflict(conflict: SyncConflict) {
  const db = await getDb();
  await db.runAsync(`DELETE FROM sync_conflicts WHERE id = ?`, [conflict.id]);
  await db.runAsync(`DELETE FROM outbox WHERE id = ?`, [conflict.id]);
  await refreshSyncCounts();
  useSyncStore.getState().bumpDataVersion();
}

/** Mantém a versão do vendedor: reenvia o payload local por cima do servidor. */
export async function resolveConflictKeepLocal(conflict: SyncConflict) {
  const { error } = await supabase.from(conflict.table_name).upsert(conflict.local_payload);
  if (error) throw error;
  const db = await getDb();
  await db.runAsync(`UPDATE ${conflict.table_name} SET _dirty = 0, _synced_at = ? WHERE id = ?`, [
    new Date().toISOString(),
    conflict.record_id,
  ]);
  await clearConflict(conflict);
}

/** Descarta a edição local e adota a versão do servidor. */
export async function resolveConflictKeepServer(conflict: SyncConflict) {
  const db = await getDb();
  const columns = Object.keys(conflict.server_payload);
  const values = columns.map((c) => toSqlValue(conflict.server_payload[c]));
  await db.runAsync(
    `INSERT INTO ${conflict.table_name} (${columns.join(", ")}, _dirty, _synced_at)
     VALUES (${columns.map(() => "?").join(", ")}, 0, ?)
     ON CONFLICT(id) DO UPDATE SET ${columns.map((c) => `${c} = excluded.${c}`).join(", ")}, _dirty = 0, _synced_at = excluded._synced_at`,
    [...values, new Date().toISOString()],
  );
  await clearConflict(conflict);
}
