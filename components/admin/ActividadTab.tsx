"use client";

import { useEffect, useState } from "react";
import { ADMIN_PERMISSIONS, type AdminAccount } from "@/lib/adminAuth";
import { ACTIVITY_PAGE_SIZE, fetchAdminActivity, type AdminActivity } from "@/lib/supabase/adminActivity";

const gridCols = "1.4fr 2.4fr 1fr 1.1fr";
const selectStyle: React.CSSProperties = { border: "1px solid #E2ECED", background: "#ffffff", borderRadius: 10, padding: "10px 12px", fontSize: 13, fontFamily: "inherit", color: "#143840" };

const SECTIONS: Record<string, string> = { ...Object.fromEntries(ADMIN_PERMISSIONS.map((p) => [p.key, p.label])), administradores: "Administradores" };

const ACTIONS: Record<string, string> = {
  crear: "Creó",
  crear_publicado: "Creó y publicó",
  editar: "Editó",
  eliminar: "Eliminó",
  aprobar: "Aprobó",
  rechazar: "Rechazó",
  archivar: "Archivó",
  publicar: "Publicó",
  ocultar: "Ocultó",
  destacar: "Destacó",
  quitar_destacado: "Quitó de destacados",
  responder: "Respondió a",
  invitar: "Invitó a",
  dar_acceso: "Dio acceso a",
  cambiar_permisos: "Cambió los permisos de",
  quitar_acceso: "Quitó el acceso a",
};

const FIELDS: Record<string, string> = {
  name: "nombre",
  title: "título",
  category: "categoría",
  categories: "categorías",
  location: "ubicación",
  phone: "teléfono",
  description: "descripción",
  hours: "horario",
  price: "precio",
  price_range: "rango de precio",
  status: "estado",
  date: "fecha",
  time: "hora",
  body: "contenido",
  excerpt: "resumen",
  caption: "descripción",
  logo_url: "logo",
  photo_url: "foto",
  image_url: "imagen",
  gallery_urls: "galería",
  starts_at: "inicio",
  ends_at: "fin",
};

const describeChanges = (item: AdminActivity) => [...new Set(item.changed.map((field) => FIELDS[field]).filter(Boolean))].join(", ");

export default function ActividadTab({ accounts }: { accounts: AdminAccount[] }) {
  const [items, setItems] = useState<AdminActivity[]>([]);
  const [actorEmail, setActorEmail] = useState("");
  const [section, setSection] = useState("");
  const [hasMore, setHasMore] = useState(false);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let stale = false;
    setState("loading");
    fetchAdminActivity({ actorEmail, section }).then((result) => {
      if (stale) return;
      setItems(result.items);
      setHasMore(result.items.length === ACTIVITY_PAGE_SIZE);
      setState(result.error ? "error" : "ready");
    });
    return () => {
      stale = true;
    };
  }, [actorEmail, section]);

  const loadMore = async () => {
    const result = await fetchAdminActivity({ actorEmail, section, beforeId: items[items.length - 1].id });
    if (result.error) return setState("error");
    setItems((prev) => [...prev, ...result.items]);
    setHasMore(result.items.length === ACTIVITY_PAGE_SIZE);
  };

  const message = state === "loading" ? "Cargando actividad…" : state === "error" ? "No se pudo cargar la actividad. Intenta de nuevo más tarde." : items.length === 0 ? "Todavía no hay actividad." : "";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <select aria-label="Filtrar por persona" value={actorEmail} onChange={(e) => setActorEmail(e.target.value)} style={selectStyle}>
          <option value="">Todas las personas</option>
          {accounts
            .filter((a) => !a.pending)
            .map((a) => (
              <option key={a.id} value={a.email}>
                {a.name}
              </option>
            ))}
        </select>
        <select aria-label="Filtrar por sección" value={section} onChange={(e) => setSection(e.target.value)} style={selectStyle}>
          <option value="">Todas las secciones</option>
          {Object.entries(SECTIONS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div style={{ background: "#ffffff", borderRadius: 18, overflow: "hidden", boxShadow: "0 8px 20px rgba(0,60,66,0.06)" }}>
        <div style={{ display: "grid", gridTemplateColumns: gridCols, gap: 12, padding: "14px 20px", background: "#F4FAFB", fontSize: 12, fontWeight: 700, color: "#5C7679" }}>
          <span>Quién</span>
          <span>Qué hizo</span>
          <span>Sección</span>
          <span>Cuándo</span>
        </div>
        {message && <p style={{ margin: 0, padding: 20, fontSize: 13, color: state === "error" ? "#B94A2E" : "#7FA7AA" }}>{message}</p>}
        {state !== "loading" &&
          items.map((item) => (
            <div key={item.id} style={{ display: "grid", gridTemplateColumns: gridCols, gap: 12, alignItems: "center", padding: "14px 20px", borderTop: "1px solid #EEF3F3", fontSize: 13, color: "#5C7679", overflowWrap: "anywhere" }}>
              <span>
                <strong style={{ display: "block", color: "#143840" }}>{item.actorName}</strong>
                {item.actorName !== item.actorEmail && <span style={{ fontSize: 12 }}>{item.actorEmail}</span>}
              </span>
              <span>
                {ACTIONS[item.action] ?? item.action} <strong style={{ color: "#143840" }}>{item.itemName}</strong>
                {item.action === "editar" && describeChanges(item) && <span style={{ display: "block", fontSize: 12 }}>Cambió: {describeChanges(item)}</span>}
              </span>
              <span>{SECTIONS[item.section] ?? item.section}</span>
              <span>{item.dateLabel}</span>
            </div>
          ))}
      </div>

      {hasMore && state === "ready" && (
        <button onClick={loadMore} style={{ alignSelf: "center", border: "2px solid #009BA4", background: "#ffffff", color: "#009BA4", fontWeight: 700, fontSize: 13, padding: "10px 18px", borderRadius: 10, cursor: "pointer" }}>
          Ver más
        </button>
      )}
    </div>
  );
}
