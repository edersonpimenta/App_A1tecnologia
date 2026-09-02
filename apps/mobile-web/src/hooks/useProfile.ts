import { useSession } from "../lib/SessionProvider";
import type { UserRole } from "@crm-antena1/core";

/**
 * Atalho para telas que só precisam saber o papel do usuário logado,
 * sem lidar com sessão/loading diretamente.
 */
export function useProfile() {
  const { profile, loading } = useSession();

  const hasRole = (...roles: UserRole[]) => (profile ? roles.includes(profile.role) : false);

  return { profile, loading, hasRole };
}
