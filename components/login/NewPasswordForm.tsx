"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { getCurrentUser, type CurrentUser } from "@/lib/supabase/session";

const MIN_LENGTH = 8;
const inputStyle: React.CSSProperties = { border: "1px solid #E2ECED", outline: "none", borderRadius: 10, padding: "12px 14px", fontFamily: "inherit", fontSize: 14 };

const ERRORS: Record<string, string> = {
  same_password: "La nueva contraseña debe ser distinta a la anterior.",
  weak_password: "Esa contraseña es muy fácil de adivinar. Usa una más larga, con letras y números.",
  reauthentication_needed: "Tu sesión es muy antigua. Pide un nuevo enlace para cambiar tu contraseña.",
};

// Aquí llega el enlace del correo de recuperación; /auth/callback ya inició la sesión.
export default function NewPasswordForm() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null | undefined>(undefined);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getCurrentUser()
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (password.length < MIN_LENGTH) return setError(`Usa al menos ${MIN_LENGTH} caracteres.`);
    if (password !== confirmation) return setError("Las contraseñas no coinciden.");
    setError("");
    setSubmitting(true);
    const { error: updateError } = await createClient().auth.updateUser({ password });
    setSubmitting(false);
    if (updateError) return setError(ERRORS[updateError.code ?? ""] ?? "No se pudo guardar la contraseña. Intenta de nuevo.");
    router.push(user.accountHref);
  };

  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 44 }}>
      <form onSubmit={handleSubmit} style={{ width: "100%", maxWidth: 400, display: "flex", flexDirection: "column", gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: "#143840" }}>Nueva contraseña</h1>
        {user === undefined && <p style={{ margin: 0, fontSize: 13, color: "#3B5C61" }}>Cargando…</p>}
        {user === null && (
          <p style={{ margin: 0, fontSize: 13, color: "#3B5C61", lineHeight: 1.6 }}>
            El enlace ya no es válido.{" "}
            <Link href="/login" style={{ fontWeight: 700 }}>
              Pide uno nuevo desde Iniciar sesión
            </Link>
            .
          </p>
        )}
        {user && (
          <>
            <p style={{ margin: "0 0 8px", fontSize: 13, color: "#3B5C61" }}>
              Crea una contraseña nueva para <strong>{user.email}</strong>.
            </p>
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" autoComplete="new-password" aria-label="Nueva contraseña" placeholder="Nueva contraseña" style={inputStyle} />
            <input value={confirmation} onChange={(e) => setConfirmation(e.target.value)} type="password" autoComplete="new-password" aria-label="Repite la contraseña" placeholder="Repite la contraseña" style={inputStyle} />
            {error && (
              <p role="alert" style={{ margin: 0, fontSize: 12, color: "#E23E7E", fontWeight: 600 }}>
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              style={{ border: "none", background: "#EB600A", color: "#ffffff", fontWeight: 700, fontSize: 14, padding: 13, borderRadius: 10, cursor: submitting ? "default" : "pointer", opacity: submitting ? 0.6 : 1 }}
            >
              {submitting ? "Guardando…" : "Guardar contraseña"}
            </button>
          </>
        )}
      </form>
    </div>
  );
}
