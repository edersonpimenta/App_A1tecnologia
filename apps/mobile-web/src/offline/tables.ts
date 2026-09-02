/**
 * Metadados das tabelas sincronizáveis (offline-first). Mantém a lista de
 * colunas em um único lugar, usada tanto para montar SQL do SQLite local
 * quanto para saber o que selecionar/enviar ao Supabase.
 */
export type SyncableTableName =
  | "organizations"
  | "contacts"
  | "deals"
  | "activities"
  | "notes"
  | "site_surveys";

export const SYNCABLE_TABLES: Record<SyncableTableName, readonly string[]> = {
  organizations: [
    "id",
    "name",
    "cnpj",
    "type",
    "units_count",
    "stores_count",
    "city",
    "state",
    "address",
    "website",
    "segment",
    "brand_network",
    "owner_id",
    "created_at",
    "updated_at",
    "created_by",
    "deleted_at",
  ],
  contacts: [
    "id",
    "organization_id",
    "name",
    "job_title",
    "decision_role",
    "phone",
    "whatsapp",
    "email",
    "preferred_channel",
    "lgpd_opt_in",
    "lgpd_opt_in_at",
    "owner_id",
    "created_at",
    "updated_at",
    "created_by",
    "deleted_at",
  ],
  deals: [
    "id",
    "title",
    "organization_id",
    "pipeline_id",
    "stage_id",
    "estimated_value",
    "final_value",
    "probability",
    "expected_close_date",
    "source",
    "owner_id",
    "lost_reason",
    "competitor",
    "tags",
    "stage_entered_at",
    "created_at",
    "updated_at",
    "created_by",
    "deleted_at",
  ],
  activities: [
    "id",
    "type",
    "deal_id",
    "contact_id",
    "organization_id",
    "owner_id",
    "due_at",
    "completed_at",
    "duration_minutes",
    "outcome",
    "notes",
    "created_at",
    "updated_at",
    "created_by",
    "deleted_at",
  ],
  notes: [
    "id",
    "body",
    "deal_id",
    "contact_id",
    "organization_id",
    "created_at",
    "updated_at",
    "created_by",
    "deleted_at",
  ],
  site_surveys: [
    "id",
    "deal_id",
    "organization_id",
    "sections",
    "responsible_id",
    "signature_url",
    "signed_at",
    "created_at",
    "updated_at",
    "created_by",
    "deleted_at",
  ],
};

/** Campos booleanos armazenados como INTEGER 0/1 no SQLite. */
export const BOOLEAN_COLUMNS: Partial<Record<SyncableTableName, string[]>> = {
  contacts: ["lgpd_opt_in"],
};

/** Campos armazenados como JSON (TEXT) no SQLite. */
export const JSON_COLUMNS: Partial<Record<SyncableTableName, string[]>> = {
  deals: ["tags"],
  site_surveys: ["sections"],
};

export const READONLY_CACHE_TABLES = ["pipelines", "pipeline_stages"] as const;
