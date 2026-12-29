"use client";

import { useEffect } from "react";
import { MCP_ENDPOINT, MCP_TOOLS } from "@/lib/mcpTools";

type ModelContext = {
  registerTool: (tool: object, options?: { signal: AbortSignal }) => unknown;
};

async function callTool(name: string, args: unknown) {
  const response = await fetch(MCP_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args ?? {} } }),
  });
  const { result, error } = await response.json();
  if (error) throw new Error(error.message);
  return result;
}

// Registra las herramientas en navegadores con WebMCP; en los demás no hace nada.
export default function WebMcpTools() {
  useEffect(() => {
    const modelContext = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
    if (!modelContext?.registerTool) return;

    const controller = new AbortController();
    for (const tool of MCP_TOOLS) {
      // Es una API experimental: si falla, el sitio debe seguir igual. Puede
      // lanzar el error directamente o devolver una promesa rechazada.
      void (async () => modelContext.registerTool({ ...tool, execute: (args: unknown) => callTool(tool.name, args) }, { signal: controller.signal }))().catch(() => {});
    }
    return () => controller.abort();
  }, []);

  return null;
}
