"use client";

import { useState } from "react";
import { ADMIN_PERMISSIONS, type AdminAccount, type AdminPermission } from "@/lib/adminAuth";

type AdminAccessModalProps = {
  // Sin cuenta: invita a alguien nuevo. Con cuenta: cambia sus permisos.
  account: AdminAccount | null;
  existingEmails: string[];
  onClose: () => void;
  onSave: (values: { email: string; permissions: AdminPermission[] }) => Promise<string | null>;
};

const labelStyle: React.CSSProperties = { fontSize: 13, fontWeight: 700, color: "#143840" };
const inputStyle: React.CSSProperties = { border: "1px solid #E2ECED", outline: "none", borderRadius: 10, padding: "11px 14px", fontSize: 14, fontFamily: "inherit" };

export default function AdminAccessModal({ account, existingEmails, onClose, onSave }: AdminAccessModalProps) {
  const [email, setEmail] = useState(account?.email ?? "");
  const [permissions, setPermissions] = useState<AdminPermission[]>(account?.permissions ?? []);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const toggle = (key: AdminPermission) => setPermissions((prev) => (prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]));

  const handleSave = async () => {
    const value = email.trim().toLowerCase();
    if (!account) {
      if (!/^\S+@\S+\.\S+$/.test(value)) return setError("Ingresa un correo válido.");
      if (existingEmails.some((e) => e.toLowerCase() === value)) return setError("Ya existe un administrador con ese correo.");
    }
    if (permissions.length === 0) return setError("Selecciona al menos una tarea.");
    setError("");
    setSaving(true);
    const saveError = await onSave({ email: value, permissions });
    setSaving(false);
    if (saveError) setError(saveError);
  };

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(20,56,64,0.55)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-access-title"
        onClick={(e) => e.stopPropagation()}
        style={{ background: "#ffffff", borderRadius: 20, padding: 32, maxWidth: 520, width: "100%", maxHeight: "90vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: 14, boxShadow: "0 24px 50px rgba(0,0,0,0.25)" }}
      >
        <h3 id="admin-access-title" style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#143840" }}>
          {account ? `Permisos de ${account.name}` : "Invitar administrador"}
        </h3>

        {!account && (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label htmlFor="admin-email" style={labelStyle}>
              Correo electrónico
            </label>
            <input id="admin-email" value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="nombre@visitsancarlos.com.mx" style={inputStyle} />
            <span style={{ fontSize: 12, color: "#5C7679", lineHeight: 1.5 }}>
              La invitación no se envía por correo: avísale tú. Esa persona entra en Iniciar sesión → Administrador con este mismo correo, creando una contraseña o con Google o Facebook.
            </span>
          </div>
        )}

        <fieldset style={{ border: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 8 }}>
          <legend style={{ ...labelStyle, padding: 0, marginBottom: 8 }}>¿Qué puede hacer?</legend>
          {ADMIN_PERMISSIONS.map((p) => {
            const checked = permissions.includes(p.key);
            return (
              <label key={p.key} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "10px 14px", border: `1px solid ${checked ? "#009BA4" : "#E2ECED"}`, background: checked ? "#F4FAFB" : "#ffffff", borderRadius: 10, cursor: "pointer" }}>
                <input type="checkbox" checked={checked} onChange={() => toggle(p.key)} style={{ marginTop: 2, width: 16, height: 16, accentColor: "#009BA4" }} />
                <span>
                  <span style={{ display: "block", fontSize: 14, fontWeight: 700, color: "#143840" }}>{p.label}</span>
                  <span style={{ fontSize: 12, color: "#5C7679" }}>{p.description}</span>
                </span>
              </label>
            );
          })}
        </fieldset>

        {error && (
          <p role="alert" style={{ margin: 0, fontSize: 12, color: "#B94A2E", fontWeight: 600 }}>
            {error}
          </p>
        )}

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 6 }}>
          <button onClick={onClose} style={{ border: "2px solid #009BA4", background: "#ffffff", color: "#009BA4", fontWeight: 700, fontSize: 14, padding: "11px 22px", borderRadius: 10, cursor: "pointer" }}>
            Cancelar
          </button>
          <button onClick={handleSave} disabled={saving} style={{ border: "none", background: "#EB600A", color: "#ffffff", fontWeight: 700, fontSize: 14, padding: "11px 22px", borderRadius: 10, cursor: saving ? "default" : "pointer", opacity: saving ? 0.6 : 1 }}>
            {saving ? "Guardando…" : account ? "Guardar permisos" : "Invitar"}
          </button>
        </div>
      </div>
    </div>
  );
}
