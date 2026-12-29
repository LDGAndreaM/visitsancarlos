export type AdminRole = "super" | "limitado";

export type AdminTab =
  | "resumen"
  | "administradores"
  | "actividad"
  | "usuarios"
  | "aprobaciones"
  | "directorio"
  | "clasificados"
  | "blog"
  | "eventos"
  | "galeria"
  | "publicidad"
  | "anuncios"
  | "soporte"
  | "contacto";

// Lo que la cuenta principal puede permitir a cada administrador. Las mismas
// claves viven en Supabase (0003_permisos_y_actividad.sql), que es quien las
// hace valer: aquí solo se decide qué se muestra.
export const ADMIN_PERMISSIONS = [
  { key: "directorio", label: "Directorio", description: "Agregar, editar, destacar, archivar y eliminar negocios." },
  { key: "eventos", label: "Eventos", description: "Publicar, editar, destacar, archivar y eliminar eventos." },
  { key: "clasificados", label: "Clasificados", description: "Agregar, archivar y eliminar clasificados." },
  { key: "aprobaciones", label: "Aprobaciones", description: "Aprobar o rechazar lo que envían los usuarios, sin editarlo." },
  { key: "blog", label: "Blog", description: "Escribir, editar, publicar y eliminar artículos." },
  { key: "galeria", label: "Galería", description: "Subir, editar y eliminar fotos." },
  { key: "anuncios", label: "Publicidad y anuncios", description: "Administrar anuncios y órdenes de los clientes." },
  { key: "soporte", label: "Soporte", description: "Leer y responder el chat de soporte." },
  { key: "contacto", label: "Contacto", description: "Leer y eliminar mensajes del formulario de contacto." },
] as const;

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number]["key"];

export type AdminAccount = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  permissions: AdminPermission[];
  addedAt: string;
  pending: boolean;
};

const ALL_TABS: AdminTab[] = ["resumen", "administradores", "actividad", "usuarios", "aprobaciones", "directorio", "clasificados", "blog", "eventos", "galeria", "publicidad", "anuncios", "soporte", "contacto"];

export function tabsForAccount({ role, permissions }: Pick<AdminAccount, "role" | "permissions">): AdminTab[] {
  if (role === "super") return ALL_TABS;
  return ALL_TABS.filter((tab) => tab === "resumen" || permissions.includes((tab === "publicidad" ? "anuncios" : tab) as AdminPermission));
}
