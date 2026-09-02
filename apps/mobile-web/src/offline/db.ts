import * as SQLite from "expo-sqlite";

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * Banco local (offline-first). Cada tabela sincronizável carrega as mesmas
 * colunas de negócio da tabela Supabase correspondente, mais `_dirty`
 * (há edição local ainda não enviada) e `_synced_at` (último pull bem
 * sucedido). `pipelines`/`pipeline_stages` são cache somente-leitura — o
 * time não edita funil pelo app, então não passam pela fila de saída.
 */
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync("crm_antena1.db").then(async (db) => {
      await db.execAsync(`
        PRAGMA journal_mode = WAL;

        CREATE TABLE IF NOT EXISTS organizations (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          cnpj TEXT,
          type TEXT NOT NULL,
          units_count INTEGER,
          stores_count INTEGER,
          city TEXT,
          state TEXT,
          address TEXT,
          website TEXT,
          segment TEXT,
          brand_network TEXT,
          owner_id TEXT,
          created_at TEXT,
          updated_at TEXT,
          created_by TEXT,
          deleted_at TEXT,
          _dirty INTEGER NOT NULL DEFAULT 0,
          _synced_at TEXT
        );

        CREATE TABLE IF NOT EXISTS contacts (
          id TEXT PRIMARY KEY,
          organization_id TEXT NOT NULL,
          name TEXT NOT NULL,
          job_title TEXT,
          decision_role TEXT NOT NULL,
          phone TEXT,
          whatsapp TEXT,
          email TEXT,
          preferred_channel TEXT,
          lgpd_opt_in INTEGER NOT NULL DEFAULT 0,
          lgpd_opt_in_at TEXT,
          owner_id TEXT,
          created_at TEXT,
          updated_at TEXT,
          created_by TEXT,
          deleted_at TEXT,
          _dirty INTEGER NOT NULL DEFAULT 0,
          _synced_at TEXT
        );

        CREATE TABLE IF NOT EXISTS deals (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          organization_id TEXT NOT NULL,
          pipeline_id TEXT NOT NULL,
          stage_id TEXT NOT NULL,
          estimated_value REAL,
          final_value REAL,
          probability INTEGER,
          expected_close_date TEXT,
          source TEXT,
          owner_id TEXT NOT NULL,
          lost_reason TEXT,
          competitor TEXT,
          tags TEXT,
          stage_entered_at TEXT,
          created_at TEXT,
          updated_at TEXT,
          created_by TEXT,
          deleted_at TEXT,
          _dirty INTEGER NOT NULL DEFAULT 0,
          _synced_at TEXT
        );

        CREATE TABLE IF NOT EXISTS activities (
          id TEXT PRIMARY KEY,
          type TEXT NOT NULL,
          deal_id TEXT,
          contact_id TEXT,
          organization_id TEXT,
          owner_id TEXT NOT NULL,
          due_at TEXT,
          completed_at TEXT,
          duration_minutes INTEGER,
          outcome TEXT,
          notes TEXT,
          created_at TEXT,
          updated_at TEXT,
          created_by TEXT,
          deleted_at TEXT,
          _dirty INTEGER NOT NULL DEFAULT 0,
          _synced_at TEXT
        );

        CREATE TABLE IF NOT EXISTS notes (
          id TEXT PRIMARY KEY,
          body TEXT NOT NULL,
          deal_id TEXT,
          contact_id TEXT,
          organization_id TEXT,
          created_at TEXT,
          updated_at TEXT,
          created_by TEXT,
          deleted_at TEXT,
          _dirty INTEGER NOT NULL DEFAULT 0,
          _synced_at TEXT
        );

        CREATE TABLE IF NOT EXISTS site_surveys (
          id TEXT PRIMARY KEY,
          deal_id TEXT NOT NULL,
          organization_id TEXT NOT NULL,
          sections TEXT NOT NULL DEFAULT '{}',
          responsible_id TEXT,
          signature_url TEXT,
          signed_at TEXT,
          created_at TEXT,
          updated_at TEXT,
          created_by TEXT,
          deleted_at TEXT,
          _dirty INTEGER NOT NULL DEFAULT 0,
          _synced_at TEXT
        );

        -- Fotos não passam pela fila genérica (outbox): o arquivo precisa
        -- ser enviado ao Storage antes da linha existir no Supabase — ver
        -- src/offline/photoQueue.ts. local_uri é o arquivo no dispositivo
        -- (sempre existe); remote_path só é preenchido depois do upload.
        CREATE TABLE IF NOT EXISTS site_survey_photos (
          id TEXT PRIMARY KEY,
          site_survey_id TEXT NOT NULL,
          section_key TEXT NOT NULL,
          local_uri TEXT NOT NULL,
          remote_path TEXT,
          latitude REAL,
          longitude REAL,
          taken_at TEXT NOT NULL,
          created_by TEXT,
          uploaded INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS pipelines (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          is_default INTEGER NOT NULL DEFAULT 0,
          archived INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS pipeline_stages (
          id TEXT PRIMARY KEY,
          pipeline_id TEXT NOT NULL,
          name TEXT NOT NULL,
          position INTEGER NOT NULL,
          color TEXT NOT NULL,
          probability INTEGER NOT NULL,
          max_days_in_stage INTEGER,
          is_won INTEGER NOT NULL DEFAULT 0,
          is_lost INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS outbox (
          id TEXT PRIMARY KEY,
          table_name TEXT NOT NULL,
          record_id TEXT NOT NULL,
          operation TEXT NOT NULL,
          payload TEXT NOT NULL,
          base_updated_at TEXT,
          created_at TEXT NOT NULL,
          synced_at TEXT,
          error TEXT
        );

        CREATE TABLE IF NOT EXISTS sync_conflicts (
          id TEXT PRIMARY KEY,
          table_name TEXT NOT NULL,
          record_id TEXT NOT NULL,
          local_payload TEXT NOT NULL,
          server_payload TEXT NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sync_meta (
          table_name TEXT PRIMARY KEY,
          last_pulled_at TEXT
        );
      `);
      return db;
    });
  }
  return dbPromise;
}
