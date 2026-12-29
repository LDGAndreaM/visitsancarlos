import { createClient } from "@/lib/supabase/client";
import type { AdminAccount, AdminPermission, AdminRole } from "@/lib/adminAuth";

export async function getCurrentAdminAccount(): Promise<AdminAccount | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile || profile.admin_role === "none") return null;

  return {
    id: profile.id,
    name: profile.full_name || profile.email,
    email: profile.email,
    role: profile.admin_role as AdminRole,
    permissions: profile.admin_permissions ?? [],
    addedAt: new Date(profile.created_at).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" }),
    pending: false,
  };
}

export async function fetchAdminAccounts(): Promise<AdminAccount[]> {
  const supabase = createClient();

  const { data: profiles } = await supabase
    .from("profiles")
    .select("*")
    .in("admin_role", ["super", "limitado"]);

  const { data: invites } = await supabase.from("admin_invites").select("*");

  const active: AdminAccount[] = (profiles ?? []).map((p) => ({
    id: p.id,
    name: p.full_name || p.email,
    email: p.email,
    role: p.admin_role as AdminRole,
    permissions: p.admin_permissions ?? [],
    addedAt: new Date(p.created_at).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" }),
    pending: false,
  }));

  const pending: AdminAccount[] = (invites ?? []).map((i) => ({
    id: "invite:" + i.email,
    name: i.email,
    email: i.email,
    role: i.role as AdminRole,
    permissions: i.permissions ?? [],
    addedAt: new Date(i.created_at).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" }),
    pending: true,
  }));

  return [...active, ...pending];
}

const SAVE_ERROR = "No se pudo guardar. Intenta de nuevo.";

export async function inviteAdmin(email: string, permissions: AdminPermission[]): Promise<{ error: string | null }> {
  const supabase = createClient();
  const { error } = await supabase.rpc("invite_admin", { invite_email: email, invite_permissions: permissions });
  return { error: error ? SAVE_ERROR : null };
}

export async function updateAdminPermissions(account: AdminAccount, permissions: AdminPermission[]): Promise<{ error: string | null }> {
  const supabase = createClient();
  const { data, error } = account.pending
    ? await supabase.from("admin_invites").update({ permissions }).eq("email", account.email).select("email")
    : await supabase.from("profiles").update({ admin_permissions: permissions }).eq("id", account.id).select("id");
  return { error: error || !data?.length ? SAVE_ERROR : null };
}

export async function revokeAdmin(account: AdminAccount): Promise<{ error: string | null }> {
  const supabase = createClient();
  const { error } = account.pending
    ? await supabase.from("admin_invites").delete().eq("email", account.email)
    : await supabase.rpc("revoke_admin", { target: account.id });
  return { error: error ? "No se pudo quitar el acceso. Intenta de nuevo." : null };
}

export async function signOutAdmin(): Promise<void> {
  const supabase = createClient();
  await supabase.auth.signOut();
}
