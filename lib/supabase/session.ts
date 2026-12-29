import { createClient } from "@/lib/supabase/client";

// accountHref es el panel al que lleva "Mi cuenta": el administrativo para los
// administradores y el dashboard para los demás. Solo decide el enlace; el
// acceso lo revisa cada panel.
export type CurrentUser = { id: string; name: string; email: string; accountHref: "/admin" | "/dashboard" };

export async function getCurrentUser(): Promise<CurrentUser | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase.from("profiles").select("full_name, email, admin_role").eq("id", user.id).single();
  const isAdmin = profile?.admin_role === "super" || profile?.admin_role === "limitado";
  return {
    id: user.id,
    name: profile?.full_name || profile?.email || "Usuario",
    email: profile?.email ?? user.email ?? "",
    accountHref: isAdmin ? "/admin" : "/dashboard",
  };
}

export async function signOutUser(): Promise<void> {
  const supabase = createClient();
  await supabase.auth.signOut();
}

export async function updateMyName(userId: string, fullName: string): Promise<void> {
  const supabase = createClient();
  await supabase.from("profiles").update({ full_name: fullName }).eq("id", userId);
}
