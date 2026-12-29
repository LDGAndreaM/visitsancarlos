import { NextResponse } from "next/server";
import { MCP_ENDPOINT, MCP_SERVER_INFO, MCP_TOOLS } from "@/lib/mcpTools";
import { absoluteUrl, SITE_DESCRIPTION } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  return NextResponse.json({
    ...MCP_SERVER_INFO,
    description: SITE_DESCRIPTION,
    protocolVersion: "2025-06-18",
    serverInfo: MCP_SERVER_INFO,
    transport: { type: "streamable-http", endpoint: absoluteUrl(MCP_ENDPOINT) },
    capabilities: { tools: {} },
    tools: MCP_TOOLS,
  });
}
