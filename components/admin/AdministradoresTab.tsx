import { ADMIN_PERMISSIONS, type AdminAccount } from "@/lib/adminAuth";

const gridCols = "minmax(0,1.3fr) minmax(0,1.6fr) minmax(0,2fr) minmax(0,0.7fr) minmax(0,0.9fr) minmax(0,1.5fr)";

type AdministradoresTabProps = {
  accounts: AdminAccount[];
  currentAccount: AdminAccount;
  onOpenAdd: () => void;
  onEdit: (account: AdminAccount) => void;
  onRemove: (id: string) => void;
};

export default function AdministradoresTab({ accounts, currentAccount, onOpenAdd, onEdit, onRemove }: AdministradoresTabProps) {
  const isSuper = currentAccount.role === "super";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <p style={{ margin: 0, fontSize: 13, color: "#5C7679", maxWidth: 560 }}>
          Solo la cuenta principal (visit.sancarlos.son@gmail.com) puede invitar o quitar administradores y elegir qué tareas puede hacer cada quien. Una invitación se activa cuando esa persona
          entra por primera vez con ese correo. Lo que hace cada quien aparece en Actividad.
        </p>
        {isSuper && (
          <button onClick={onOpenAdd} style={{ border: "none", background: "#EB600A", color: "#ffffff", fontWeight: 700, fontSize: 13, padding: "10px 18px", borderRadius: 10, cursor: "pointer", flexShrink: 0 }}>
            + Invitar administrador
          </button>
        )}
      </div>

      <div style={{ background: "#ffffff", borderRadius: 18, overflow: "hidden", boxShadow: "0 8px 20px rgba(0,60,66,0.06)" }}>
        <div style={{ display: "grid", gridTemplateColumns: gridCols, gap: 12, padding: "14px 20px", background: "#F4FAFB", fontSize: 12, fontWeight: 700, color: "#5C7679" }}>
          <span>Nombre</span>
          <span>Correo</span>
          <span>Tareas permitidas</span>
          <span>Estado</span>
          <span>Agregado</span>
          <span />
        </div>
        {accounts.map((a) => {
          const isSelf = a.id === currentAccount.id;
          const canManage = isSuper && a.role !== "super";
          return (
            <div key={a.id} style={{ display: "grid", gridTemplateColumns: gridCols, gap: 12, overflowWrap: "anywhere", alignItems: "center", padding: "14px 20px", borderTop: "1px solid #EEF3F3" }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: "#143840" }}>
                {a.name}
                {isSelf && <span style={{ fontSize: 12, fontWeight: 600, color: "#7FA7AA" }}> (tú)</span>}
              </span>
              <span style={{ fontSize: 13, color: "#5C7679", overflowWrap: "anywhere" }}>{a.email}</span>
              <span style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {(a.role === "super" ? ["Todas"] : ADMIN_PERMISSIONS.filter((p) => a.permissions.includes(p.key)).map((p) => p.label)).map((label) => (
                  <span
                    key={label}
                    style={{ fontSize: 11.5, fontWeight: 700, color: a.role === "super" ? "#EB600A" : "#009BA4", background: a.role === "super" ? "#FDEEE4" : "#E5F6F7", padding: "4px 10px", borderRadius: 999 }}
                  >
                    {label}
                  </span>
                ))}
                {a.role !== "super" && a.permissions.length === 0 && <span style={{ fontSize: 12, color: "#B94A2E" }}>Ninguna</span>}
              </span>
              <span style={{ fontSize: 12, fontWeight: 700, color: a.pending ? "#B94A2E" : "#2E9E5B" }}>{a.pending ? "Invitado" : "Activo"}</span>
              <span style={{ fontSize: 13, color: "#5C7679" }}>{a.addedAt}</span>
              {canManage ? (
                <span style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <button
                    onClick={() => onEdit(a)}
                    style={{ border: "2px solid #E2ECED", background: "#ffffff", color: "#009BA4", fontWeight: 700, fontSize: 12, padding: "8px 12px", borderRadius: 8, cursor: "pointer" }}
                  >
                    Permisos
                  </button>
                  <button
                    onClick={() => onRemove(a.id)}
                    style={{ border: "2px solid #E2ECED", background: "#ffffff", color: "#B94A2E", fontWeight: 700, fontSize: 12, padding: "8px 12px", borderRadius: 8, cursor: "pointer" }}
                  >
                    Quitar
                  </button>
                </span>
              ) : (
                <span />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
