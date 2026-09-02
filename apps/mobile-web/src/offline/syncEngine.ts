import { isConflict } from "@crm-antena1/core";
import { getDb } from "./db";
import { supabase } from "../lib/supabase";
import { READONLY_CACHE_TABLES, SYNCABLE_TABLES, type SyncableTableName } from "./tables";
import { useSyncStore } from "./syncStore";
import { toSqlValue, type SqlValue } from "./offlineStore";
import { pushPendingPhotos, uploadSignatureIfLocal } from "./photoQueue";

const EPOCH = "1970-01-01T00:00:00.000Z";

type OutboxRow = {
  id: string;
  table_name: SyncableTableName;
  record_id: string;
  operation: "insert" | "update" | "delete";
  payload: string;
  base_updated_at: string | null;
};

async function pushOutbox() {
  const db = await getDb();
  const pending = await db.getAllAsync<OutboxRow>(
    `SELECT * FROM outbox WHERE synced_at IS NULL AND error IS NULL ORDER BY created_at ASC`,
  );

  for (const row of pending) {
    const payload = JSON.parse(row.payload) as Record<string, unknown>;

    try {
      // A assinatura da visita técnica pode ter sido capturada offline —
      // "signature_url" ainda aponta pro arquivo local. Resolve para o
      // caminho remoto só no payload enviado; a linha local continua
      // apontando pro arquivo no dispositivo (é o que a UI local usa).
      if (row.table_name === "site_surveys" && typeof payload.signature_url === "string") {
        payload.signature_url = await uploadSignatureIfLocal(
          row.record_id,
          payload.signature_url as string,
        );
      }

      if (row.operation === "delete") {
        const { error } = await supabase
          .from(row.table_name)
          .update({ deleted_at: payload.deleted_at })
          .eq("id", row.record_id);
        if (error) throw error;
      } else if (row.operation === "update" && row.base_updated_at) {
        const { data: serverRow, error: fetchError } = await supabase
          .from(row.table_name)
          .select("updated_at")
          .eq("id", row.record_id)
          .maybeSingle();
        if (fetchError) throw fetchError;

        if (isConflict(serverRow?.updated_at as string | undefined, row.base_updated_at)) {
          const { data: fullServerRow } = await supabase
            .from(row.table_name)
            .select("*")
            .eq("id", row.record_id)
            .maybeSingle();
          await db.runAsync(
            `INSERT INTO sync_conflicts (id, table_name, record_id, local_payload, server_payload, created_at)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
              row.id,
              row.table_name,
              row.record_id,
              JSON.stringify(payload),
              JSON.stringify(fullServerRow ?? {}),
              new Date().toISOString(),
            ],
          );
          await db.runAsync(`UPDATE outbox SET error = 'conflict' WHERE id = ?`, [row.id]);
          continue;
        }

        const { error } = await supabase.from(row.table_name).upsert(payload);
        if (error) throw error;
      } else {
        // insert (ou update mesclado a partir de um insert ainda não sincronizado)
        const { error } = await supabase.from(row.table_name).upsert(payload);
        if (error) throw error;
      }

      await db.runAsync(`UPDATE outbox SET synced_at = ? WHERE id = ?`, [new Date().toISOString(), row.id]);
      await db.runAsync(`UPDATE ${row.table_name} SET _dirty = 0, _synced_at = ? WHERE id = ?`, [
        new Date().toISOString(),
        row.record_id,
      ]);
    } catch (err) {
      // Provavelmente sem conectividade — para por aqui e tenta de novo na
      // próxima chamada de sync, mantendo a ordem da fila.
      // eslint-disable-next-line no-console
      console.warn(`[sync] falha ao enviar ${row.table_name}/${row.record_id}:`, err);
      break;
    }
  }
}

async function pullTable(table: SyncableTableName | (typeof READONLY_CACHE_TABLES)[number]) {
  const db = await getDb();
  const meta = await db.getFirstAsync<{ last_pulled_at: string | null }>(
    `SELECT last_pulled_at FROM sync_meta WHERE table_name = ?`,
    [table],
  );
  const since = meta?.last_pulled_at ?? EPOCH;

  const { data, error } = await supabase.from(table).select("*").gte("updated_at", since).order("updated_at", {
    ascending: true,
  });
  if (error) throw error;
  if (!data || data.length === 0) return;

  const isSyncable = table in SYNCABLE_TABLES;
  const columns = isSyncable ? SYNCABLE_TABLES[table as SyncableTableName] : Object.keys(data[0]);

  for (const serverRow of data as Record<string, unknown>[]) {
    if (isSyncable) {
      const localRow = await db.getFirstAsync<{ _dirty: number }>(`SELECT _dirty FROM ${table} WHERE id = ?`, [
        serverRow.id as string,
      ]);
      if (localRow?._dirty) continue; // edição local pendente — não sobrescreve, o push resolve depois
    }

    const cols = isSyncable ? columns : columns.filter((c) => !c.startsWith("_"));
    const updates = cols.map((c) => `${c} = excluded.${c}`).join(", ");
    const values: SqlValue[] = cols.map((c) => toSqlValue(serverRow[c]));

    const extraCols = isSyncable ? [...cols, "_dirty", "_synced_at"] : cols;
    const extraPlaceholders = isSyncable ? [...cols.map(() => "?"), "0", "?"] : cols.map(() => "?");
    const extraValues: SqlValue[] = isSyncable ? [...values, new Date().toISOString()] : values;

    await db.runAsync(
      `INSERT INTO ${table} (${extraCols.join(", ")}) VALUES (${extraPlaceholders.join(", ")})
       ON CONFLICT(id) DO UPDATE SET ${updates}${isSyncable ? ", _dirty = 0, _synced_at = excluded._synced_at" : ""}`,
      extraValues,
    );
  }

  const maxUpdatedAt = (data[data.length - 1] as Record<string, unknown>).updated_at as string;
  await db.runAsync(
    `INSERT INTO sync_meta (table_name, last_pulled_at) VALUES (?, ?)
     ON CONFLICT(table_name) DO UPDATE SET last_pulled_at = excluded.last_pulled_at`,
    [table, maxUpdatedAt],
  );
}

async function pullChanges() {
  for (const table of Object.keys(SYNCABLE_TABLES) as SyncableTableName[]) {
    await pullTable(table);
  }
  for (const table of READONLY_CACHE_TABLES) {
    await pullTable(table);
  }
}

export async function refreshSyncCounts() {
  const db = await getDb();
  const pending = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM outbox WHERE synced_at IS NULL AND error IS NULL`,
  );
  const conflicts = await db.getFirstAsync<{ count: number }>(`SELECT COUNT(*) as count FROM sync_conflicts`);
  useSyncStore.getState().setCounts(pending?.count ?? 0, conflicts?.count ?? 0);
}

let syncInFlight: Promise<void> | null = null;

/** Ponto de entrada único de sincronização — chamado ao reconectar, ao voltar
 * ao primeiro plano e pelo botão "Sincronizar agora". Reentrante-seguro:
 * chamadas concorrentes reaproveitam a mesma promise em andamento. */
export function runFullSync(): Promise<void> {
  if (syncInFlight) return syncInFlight;

  const { setSyncing, setLastSynced, setError, bumpDataVersion } = useSyncStore.getState();
  setSyncing(true);
  setError(null);

  syncInFlight = (async () => {
    try {
      await pushOutbox();
      await pushPendingPhotos();
      await pullChanges();
      await refreshSyncCounts();
      setLastSynced(new Date().toISOString());
      bumpDataVersion();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao sincronizar");
    } finally {
      setSyncing(false);
      syncInFlight = null;
    }
  })();

  return syncInFlight;
}
