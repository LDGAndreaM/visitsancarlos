// Contenido público del sitio para asistentes de IA: lo usan /llms.txt, la
// versión Markdown del inicio y el servidor MCP (/api/mcp). Solo lee negocios y
// eventos ya aprobados; los clasificados se dejan fuera a propósito porque
// traen teléfonos de particulares.
import { FAQ_COLUMNS } from "@/lib/acercaDeData";
import { fetchApprovedBusinesses } from "@/lib/supabase/businesses";
import { fetchApprovedEvents } from "@/lib/supabase/events";
import { absoluteUrl, CONTACT_EMAIL_GENERAL, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

const CACHE_MS = 60_000;

// Guarda el resultado un minuto para que muchas consultas seguidas no se
// conviertan en muchas consultas a Supabase. Los errores no se guardan.
function cached<T>(load: () => Promise<T>): () => Promise<T> {
  let value: Promise<T> | null = null;
  let expires = 0;
  return () => {
    if (!value || Date.now() > expires) {
      expires = Date.now() + CACHE_MS;
      value = load().catch((error) => {
        value = null;
        throw error;
      });
    }
    return value;
  };
}

const getBusinesses = cached(fetchApprovedBusinesses);
const getEvents = cached(fetchApprovedEvents);

const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export async function searchBusinesses({ query = "", category = "", limit = 10 }: { query?: string; category?: string; limit?: number }) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return (await getBusinesses())
    .filter((b) => !category || normalize(b.category) === normalize(category))
    .filter((b) => {
      const text = normalize([b.name, b.category, b.location, b.description, ...(b.features ?? [])].join(" "));
      return words.every((word) => text.includes(word));
    })
    .slice(0, limit)
    .map((b) => ({
      name: b.name,
      category: b.category,
      location: b.location,
      phone: b.phone,
      priceRange: b.price,
      description: b.description,
      url: absoluteUrl(`/directorio/${b.id}`),
    }));
}

export async function upcomingEvents({ limit = 10 }: { limit?: number }) {
  // Sonora está siempre en UTC-7.
  const today = new Date(Date.now() - 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return (await getEvents())
    .filter((e) => e.endDate >= today)
    .slice(0, limit)
    .map((e) => ({
      name: e.name,
      category: e.category,
      startDate: e.date,
      endDate: e.endDate,
      time: e.time,
      place: e.place,
      cost: e.cost,
      description: e.description,
      url: absoluteUrl("/eventos"),
    }));
}

const PAGES: [path: string, title: string, description: string][] = [
  ["/directorio", "Directorio", "hoteles, restaurantes, doctores y negocios de San Carlos y Guaymas"],
  ["/eventos", "Eventos", "calendario de festivales, deportes, gastronomía y actividades comunitarias"],
  ["/clasificados", "Clasificados", "artículos y anuncios de la comunidad"],
  ["/blog", "Blog", "guías locales de qué hacer, qué comer y qué visitar"],
  ["/galeria", "Galería", "fotos de San Carlos y Guaymas"],
];

const INFO_PAGES: [path: string, title: string, description: string][] = [
  ["/acerca-de", "Acerca de", "qué es Visit San Carlos, misión y preguntas frecuentes"],
  ["/paquetes", "Publicidad", "paquetes y precios para anunciar un negocio"],
  ["/contacto", "Contacto", "formulario y correo de contacto"],
  ["/soporte", "Soporte", "ayuda para usuarios y negocios"],
  ["/politicas-de-privacidad", "Políticas de privacidad", "uso de datos personales"],
  ["/terminos-y-condiciones", "Términos y condiciones", "reglas de uso del sitio"],
];

const pageLinks = (pages: typeof PAGES) => pages.map(([path, title, description]) => `- [${title}](${absoluteUrl(path)}): ${description}`);

export function llmsTxt(): string {
  return [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "## Explorar",
    ...pageLinks(PAGES),
    "",
    "## Información",
    ...pageLinks(INFO_PAGES),
    "",
    "## Para agentes",
    `- [Servidor MCP](${absoluteUrl("/.well-known/mcp/server-card.json")}): búsqueda de negocios y próximos eventos, solo lectura`,
    `- [Mapa del sitio](${absoluteUrl("/sitemap.xml")}): todas las páginas públicas`,
    "",
    `Contacto: ${CONTACT_EMAIL_GENERAL}`,
    "",
  ].join("\n");
}

// El texto lo escriben los negocios: lo dejamos en una línea y sin caracteres
// que rompan los enlaces de Markdown.
const inline = (text = "") => text.replace(/\s+/g, " ").replace(/[[\]<>`]/g, "").trim().slice(0, 200);

export async function homeMarkdown(): Promise<string> {
  const [businesses, events] = await Promise.all([
    searchBusinesses({ limit: 50 }).catch(() => []),
    upcomingEvents({ limit: 20 }).catch(() => []),
  ]);
  const list = (title: string, lines: string[]) => (lines.length ? [`## ${title}`, ...lines, ""] : []);

  return [
    llmsTxt(),
    ...list("Próximos eventos", events.map((e) => `- [${inline(e.name)}](${e.url}): ${[e.startDate, inline(e.place)].filter(Boolean).join(", ")}`)),
    ...list("Negocios del directorio", businesses.map((b) => `- [${inline(b.name)}](${b.url}): ${[b.category, b.location, b.description].map((part) => inline(part)).filter(Boolean).join(". ")}`)),
    "## Preguntas frecuentes",
    ...FAQ_COLUMNS.flatMap((column) => column.items.map((item) => `- **${item.q}** ${item.a}`)),
    "",
  ].join("\n");
}
