import type { Metadata } from "next";
import LoginPanel from "@/components/login/LoginPanel";
import NewPasswordForm from "@/components/login/NewPasswordForm";

export const metadata: Metadata = {
  title: "Nueva contraseña",
  description: "Crea una nueva contraseña para tu cuenta de Visit San Carlos.",
  robots: { index: false, follow: false },
};

export default function NuevaContrasena() {
  return (
    <div style={{ maxWidth: "100%", minHeight: "100vh", overflowX: "hidden", background: "#ffffff", display: "grid", gridTemplateColumns: "1fr 1fr" }}>
      <LoginPanel />
      <NewPasswordForm />
    </div>
  );
}
