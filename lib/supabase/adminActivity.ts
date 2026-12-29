import { createClient } from "@/lib/supabase/client";

export type AdminActivity = {
  id: number;
  actorName: string;
  actorEmail: string;
  section: string;
  action: string;
  itemName: string;
  changed: string[];
  dateLabel: string;
};

type AdminActivityRow = {
  id: number;
  created_at: string;
  actor_name: string;
  actor_email: string;
  section: string;
  action: string;
  item_name: string;
  changed: string[];
};

export const ACTIVITY_PAGE_SIZE = 50;

// El registro lo escriben los triggers de Supabase y solo lo puede leer la
// cuenta principal. `beforeId` trae la página siguiente (lo más antiguo).
export async function fetchAdminActivity({ actorEmail, section, beforeId }: { actorEmail?: string; section?: string; beforeId?: number }): Promise<{ items: AdminActivity[]; error: string | null }> {
  const supabase = createClient();
  let query = supabase.from("admin_activity").select("*").order("id", { ascending: false }).limit(ACTIVITY_PAGE_SIZE);
  if (actorEmail) query = query.eq("actor_email", actorEmail);
  if (section) query = query.eq("section", section);
  if (beforeId) query = query.lt("id", beforeId);

  const { data, error } = await query;
  const items = ((data ?? []) as AdminActivityRow[]).map((row) => ({
    id: row.id,
    actorName: row.actor_name,
    actorEmail: row.actor_email,
    section: row.section,
    action: row.action,
    itemName: row.item_name,
    changed: row.changed,
    dateLabel: new Date(row.created_at).toLocaleString("es-MX", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }),
  }));
  return { items, error: error?.message ?? null };
}
