// Herramientas para agentes de IA. Las comparten el servidor MCP (/api/mcp), su
// tarjeta pública y el registro WebMCP del navegador. Sin dependencias de
// servidor, porque también se importa desde un componente de cliente.
export const MCP_ENDPOINT = "/api/mcp";
export const MCP_SERVER_INFO = { name: "visit-san-carlos", title: "Visit San Carlos", version: "1.0.0" };

const limitSchema = { type: "integer", minimum: 1, maximum: 50, description: "Máximo de resultados (10 por defecto)" };

export const MCP_TOOLS = [
  {
    name: "buscar_negocios",
    description: "Busca hoteles, restaurantes, doctores y otros negocios del directorio de San Carlos y Guaymas, Sonora.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", maxLength: 100, description: "Palabras a buscar, por ejemplo: mariscos" },
        category: { type: "string", enum: ["HOTELES", "RESTAURANTES", "DOCTORES", "NEGOCIOS"] },
        limit: limitSchema,
      },
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "proximos_eventos",
    description: "Lista los próximos eventos de San Carlos y Guaymas, Sonora, por fecha.",
    inputSchema: { type: "object", properties: { limit: limitSchema } },
    annotations: { readOnlyHint: true },
  },
];
