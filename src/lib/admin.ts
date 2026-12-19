import type { TypedSupabaseClient } from "@/lib/supabase/client";

/** Un usuario tal como lo ve el panel de administrador (función admin_list_users). */
export type AdminUser = {
  id: string;
  email: string;
  provider: string;
  created_at: string;
  last_sign_in_at: string | null;
  banned: boolean;
  is_admin: boolean;
  sessions_done: number;
  sessions_pending: number;
  last_workout: string | null;
};

export type UserFilter = "todos" | "activos" | "bloqueados" | "admins";

export const USER_FILTERS: { id: UserFilter; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "activos", label: "Activos" },
  { id: "bloqueados", label: "Bloqueados" },
  { id: "admins", label: "Admins" },
];

export async function isAdmin(sb: TypedSupabaseClient): Promise<boolean> {
  const { data, error } = await sb.rpc("is_admin");
  if (error) throw error;
  return data === true;
}

export async function listUsers(sb: TypedSupabaseClient): Promise<AdminUser[]> {
  const { data, error } = await sb.rpc("admin_list_users");
  if (error) throw error;
  return (data ?? []).map((u) => ({
    ...u,
    sessions_done: Number(u.sessions_done),
    sessions_pending: Number(u.sessions_pending),
  }));
}

export async function setBanned(sb: TypedSupabaseClient, target: string, banned: boolean): Promise<void> {
  const { error } = await sb.rpc("admin_set_banned", { target, banned });
  if (error) throw error;
}

export async function setAdmin(sb: TypedSupabaseClient, target: string, makeAdmin: boolean): Promise<void> {
  const { error } = await sb.rpc("admin_set_admin", { target, make_admin: makeAdmin });
  if (error) throw error;
}

export async function deleteUser(sb: TypedSupabaseClient, target: string): Promise<void> {
  const { error } = await sb.rpc("admin_delete_user", { target });
  if (error) throw error;
}

/** Filtra por estado y por texto (email). */
export function filterUsers(users: AdminUser[], filter: UserFilter, query: string): AdminUser[] {
  const q = query.trim().toLowerCase();
  return users.filter((u) => {
    if (q && !u.email.toLowerCase().includes(q)) return false;
    switch (filter) {
      case "activos":
        return !u.banned;
      case "bloqueados":
        return u.banned;
      case "admins":
        return u.is_admin;
      default:
        return true;
    }
  });
}

/** Números de arriba del panel. "Activos en 7 días" = ingresó en la última semana. */
export function summarizeUsers(users: AdminUser[], now = new Date()) {
  const weekAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  return {
    total: users.length,
    activeWeek: users.filter((u) => u.last_sign_in_at && new Date(u.last_sign_in_at).getTime() >= weekAgo).length,
    banned: users.filter((u) => u.banned).length,
    workoutsDone: users.reduce((sum, u) => sum + u.sessions_done, 0),
  };
}

export function providerLabel(provider: string): string {
  if (provider === "google") return "Google";
  if (provider === "email") return "Email";
  return provider;
}
