/**
 * Papéis de RBAC do CRM Antena1 (single-tenant, 4 usuários).
 * Mantido em sincronia com o enum `user_role` em supabase/migrations.
 */
export const USER_ROLES = ["admin_gestor", "vendedor", "tecnico"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export function isUserRole(value: string): value is UserRole {
  return (USER_ROLES as readonly string[]).includes(value);
}
