import * as Crypto from "expo-crypto";
import { getDb } from "./db";
import { BOOLEAN_COLUMNS, JSON_COLUMNS, SYNCABLE_TABLES, type SyncableTableName } from "./tables";
import { useSyncStore } from "./syncStore";

export type LocalRecord = Record<string, unknown>;
export type SqlValue = string | number | null;

function encodeValue(table: SyncableTableName, column: string, value: unknown): SqlValue {
  if (value === undefined || value === null) return null;
  if (BOOLEAN_COLUMNS[table]?.includes(column)) return value ? 1 : 0;
  if (JSON_COLUMNS[table]?.includes(column)) return JSON.stringify(value ?? []);
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "object") return JSON.stringify(value);
  return value as SqlValue;
}

/** Conversão genérica de um valor vindo do Supabase (JSON) para um bind value do SQLite. */
export function toSqlValue(value: unknown): SqlValue {
  if (value === undefined || value === null) return null;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "object") return JSON.stringify(value);
  return value as SqlValue;
}

function decodeRow(table: SyncableTableName, row: LocalRecord): LocalRecord {
  const decoded: LocalRecord = { ...row };
  for (const column of BOOLEAN_COLUMNS[table] ?? []) {
    decoded[column] = !!decoded[column];
  }
  for (const column of JSON_COLUMNS[table] ?? []) {
    try {
      decoded[column] = decoded[column] ? JSON.parse(decoded[column] as string) : [];
    } catch {
      decoded[column] = [];
    }
  }
  return decoded;
}

async function upsertOutbox(
  table: SyncableTableName,
  recordId: string,
  operation: "insert" | "update" | "delete",
  payload: LocalRecord,
  baseUpdatedAt: string | null,
) {
  const db = await getDb();
  const existing = await db.getFirstAsync<{ id: string; operation: string; base_updated_at: string | null }>(
    `SELECT id, operation, base_updated_at FROM outbox WHERE table_name = ? AND record_id = ? AND synced_at IS NULL AND error IS NULL`,
    [table, recordId] satisfies SqlValue[],
  );

  if (existing) {
    // Já existe uma mutação pendente para este registro: funde nela em vez
    // de empilhar mais uma (evita reenviar histórico intermediário e
    // preserva o base_updated_at original, usado na detecção de conflito).
    const mergedOperation = existing.operation === "insert" ? "insert" : operation;
    await db.runAsync(
      `UPDATE outbox SET operation = ?, payload = ?, created_at = ? WHERE id = ?`,
      [mergedOperation, JSON.stringify(payload), new Date().toISOString(), existing.id],
    );
    return;
  }

  await db.runAsync(
    `INSERT INTO outbox (id, table_name, record_id, operation, payload, base_updated_at, created_at, synced_at, error)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL)`,
    [
      Crypto.randomUUID(),
      table,
      recordId,
      operation,
      JSON.stringify(payload),
      baseUpdatedAt,
      new Date().toISOString(),
    ],
  );
}

/** Leitura crua, sem decode de boolean/JSON — usada pelas tabelas de cache
 * somente-leitura (pipelines/pipeline_stages), que não têm essas colunas especiais. */
export async function localListRaw(
  table: string,
  whereSql = "",
  params: SqlValue[] = [],
  orderBy = "",
): Promise<LocalRecord[]> {
  const db = await getDb();
  return db.getAllAsync<LocalRecord>(
    `SELECT * FROM ${table} ${whereSql ? `WHERE ${whereSql}` : ""} ${orderBy ? `ORDER BY ${orderBy}` : ""}`,
    params,
  );
}

export async function localList(
  table: SyncableTableName,
  whereSql = "",
  params: SqlValue[] = [],
): Promise<LocalRecord[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<LocalRecord>(
    `SELECT * FROM ${table} ${whereSql ? `WHERE ${whereSql}` : ""}`,
    params,
  );
  return rows.map((row) => decodeRow(table, row));
}

export async function localGet(table: SyncableTableName, id: string): Promise<LocalRecord | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<LocalRecord>(`SELECT * FROM ${table} WHERE id = ?`, [
    id,
  ] satisfies SqlValue[]);
  return row ? decodeRow(table, row) : null;
}

export async function localInsert(
  table: SyncableTableName,
  ownerContext: { created_by?: string | null } = {},
  fields: LocalRecord,
): Promise<LocalRecord> {
  const db = await getDb();
  const now = new Date().toISOString();
  const columns = SYNCABLE_TABLES[table];

  const record: LocalRecord = {
    id: Crypto.randomUUID(),
    ...fields,
    created_at: now,
    updated_at: now,
    created_by: ownerContext.created_by ?? null,
    deleted_at: null,
  };

  const values = columns.map((c) => encodeValue(table, c, record[c] ?? null));
  const placeholders = columns.map(() => "?").join(", ");
  await db.runAsync(
    `INSERT INTO ${table} (${columns.join(", ")}, _dirty, _synced_at) VALUES (${placeholders}, 1, NULL)`,
    values,
  );

  await upsertOutbox(table, record.id as string, "insert", record, null);
  useSyncStore.getState().bumpDataVersion();
  return record;
}

export async function localUpdate(
  table: SyncableTableName,
  id: string,
  patch: LocalRecord,
): Promise<LocalRecord> {
  const db = await getDb();
  const current = await localGet(table, id);
  if (!current) throw new Error(`Registro ${id} não encontrado em ${table} local.`);

  const now = new Date().toISOString();
  const merged: LocalRecord = { ...current, ...patch, updated_at: now };
  const columns = SYNCABLE_TABLES[table];
  const values = columns.map((c) => encodeValue(table, c, merged[c] ?? null));

  await db.runAsync(
    `UPDATE ${table} SET ${columns.map((c) => `${c} = ?`).join(", ")}, _dirty = 1, _synced_at = NULL WHERE id = ?`,
    [...values, id],
  );

  // base_updated_at é o updated_at que o app tinha antes desta edição —
  // é contra ele que o motor de sync compara o servidor para detectar conflito.
  await upsertOutbox(table, id, "update", merged, (current.updated_at as string) ?? null);
  useSyncStore.getState().bumpDataVersion();
  return merged;
}

export async function localSoftDelete(table: SyncableTableName, id: string): Promise<void> {
  const db = await getDb();
  const current = await localGet(table, id);
  if (!current) return;
  const now = new Date().toISOString();

  await db.runAsync(`UPDATE ${table} SET deleted_at = ?, updated_at = ?, _dirty = 1, _synced_at = NULL WHERE id = ?`, [
    now,
    now,
    id,
  ]);

  await upsertOutbox(table, id, "delete", { id, deleted_at: now }, (current.updated_at as string) ?? null);
  useSyncStore.getState().bumpDataVersion();
}
