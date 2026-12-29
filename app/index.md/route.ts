import { homeMarkdown } from "@/lib/agentContent";

// Versión Markdown del inicio. next.config.ts la entrega en "/" cuando el
// cliente pide text/markdown, así que no debe guardarse en la CDN: si no, un
// visitante normal podría recibir este texto en lugar de la página.
export const dynamic = "force-dynamic";

export async function GET() {
  return new Response(await homeMarkdown(), {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "private, no-store", Vary: "Accept" },
  });
}
