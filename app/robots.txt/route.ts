import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

// Es una ruta y no un robots.ts porque el formato de Next.js no permite
// agregar la línea Content-Signal (cómo pueden usar el contenido las IA).
const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=no";

export function GET() {
  const body = [
    "User-Agent: *",
    `Content-Signal: ${CONTENT_SIGNAL}`,
    "Allow: /",
    ...["/admin", "/admin/", "/dashboard", "/dashboard/", "/auth/"].map((path) => `Disallow: ${path}`),
    "",
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
