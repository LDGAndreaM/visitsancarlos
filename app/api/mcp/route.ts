import { NextResponse } from "next/server";
import { searchBusinesses, upcomingEvents } from "@/lib/agentContent";
import { MCP_SERVER_INFO, MCP_TOOLS } from "@/lib/mcpTools";

// Servidor MCP mínimo (Streamable HTTP, sin sesiones): solo lectura y solo
// datos que ya son públicos en el sitio.
export const dynamic = "force-dynamic";

const PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const MAX_BODY = 16_384;

type Args = Record<string, unknown>;
const isObject = (value: unknown): value is Args => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown) => (typeof value === "string" ? value.slice(0, 100) : "");
const limit = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? Math.min(50, Math.max(1, Math.trunc(value))) : 10);

function rpcError(id: unknown, code: number, message: string, status = 200) {
  return NextResponse.json({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }, { status });
}

async function callTool(name: unknown, args: Args) {
  if (name === "buscar_negocios") return searchBusinesses({ query: text(args.query), category: text(args.category), limit: limit(args.limit) });
  if (name === "proximos_eventos") return upcomingEvents({ limit: limit(args.limit) });
  return null;
}

export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > MAX_BODY) return rpcError(null, -32600, "Request too large", 413);

  let message: unknown;
  try {
    message = JSON.parse(raw);
  } catch {
    return rpcError(null, -32700, "Parse error", 400);
  }
  if (!isObject(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    return rpcError(null, -32600, "Invalid Request", 400);
  }

  const { id, method } = message;
  // Las notificaciones no llevan id ni esperan respuesta.
  if (id === undefined) return new Response(null, { status: 202 });

  const params = isObject(message.params) ? message.params : {};
  const reply = (result: object) => NextResponse.json({ jsonrpc: "2.0", id, result });

  switch (method) {
    case "initialize": {
      const requested = String(params.protocolVersion);
      return reply({
        protocolVersion: PROTOCOL_VERSIONS.includes(requested) ? requested : PROTOCOL_VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: MCP_SERVER_INFO,
      });
    }
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools: MCP_TOOLS });
    case "tools/call": {
      try {
        const results = await callTool(params.name, isObject(params.arguments) ? params.arguments : {});
        if (!results) return rpcError(id, -32602, "Unknown tool");
        return reply({ content: [{ type: "text", text: JSON.stringify(results) }] });
      } catch {
        return reply({ content: [{ type: "text", text: "No se pudo consultar la información. Intenta más tarde." }], isError: true });
      }
    }
    default:
      return rpcError(id, -32601, "Method not found");
  }
}
