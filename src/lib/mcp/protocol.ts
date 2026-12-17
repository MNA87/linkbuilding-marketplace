import type { McpCaller } from "./apiKeys";
import { MCP_TOOLS, type ToolDef } from "./tools";

// Minimale MCP-server (Model Context Protocol) over "Streamable HTTP", zonder
// sessies: elke POST is een JSON-RPC-bericht (of een lijst) en krijgt direct
// een JSON-antwoord. Bewust zelf geschreven i.p.v. de SDK: die trekt express,
// hono e.d. mee, terwijl we hier alleen tools nodig hebben.

export const SUPPORTED_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
export const SERVER_INFO = { name: "publito", title: "Publito", version: "1.0.0" };

const INSTRUCTIONS =
  "Publito is a link-building marketplace of vetted Dutch and Belgian websites. Use search_sites to find sites " +
  "(filter by niche, country, DR, traffic, price), get_site for one site's details, list_filters for valid " +
  "niches/countries and list_orders to follow the customer's own links. Prices are in euros excl. VAT and are this " +
  "customer's own prices. This connection is read-only: to order, give the customer the order_url.";

type RpcId = string | number | null;
type RpcRequest = { jsonrpc?: unknown; id?: RpcId; method?: unknown; params?: unknown };
export type RpcResponse =
  | { jsonrpc: "2.0"; id: RpcId; result: unknown }
  | { jsonrpc: "2.0"; id: RpcId; error: { code: number; message: string } };

const ok = (id: RpcId, result: unknown): RpcResponse => ({ jsonrpc: "2.0", id, result });
const fail = (id: RpcId, code: number, message: string): RpcResponse => ({ jsonrpc: "2.0", id, error: { code, message } });

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Eén JSON-RPC-bericht. Null = notificatie (geen antwoord). */
export async function handleRpc(msg: unknown, caller: McpCaller, tools: ToolDef[] = MCP_TOOLS): Promise<RpcResponse | null> {
  if (!isObj(msg)) return fail(null, -32600, "Invalid Request");
  const req = msg as RpcRequest;
  const hasId = "id" in req && (typeof req.id === "string" || typeof req.id === "number");
  const id: RpcId = hasId ? (req.id as string | number) : null;
  if (req.jsonrpc !== "2.0" || typeof req.method !== "string") return fail(id, -32600, "Invalid Request");
  // Notificaties (zonder id), zoals notifications/initialized: niets terugsturen.
  if (!hasId) return null;
  const params = isObj(req.params) ? req.params : {};

  switch (req.method) {
    case "initialize": {
      const asked = typeof params.protocolVersion === "string" ? params.protocolVersion : "";
      return ok(id, {
        protocolVersion: SUPPORTED_VERSIONS.includes(asked) ? asked : SUPPORTED_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: INSTRUCTIONS,
      });
    }
    case "ping":
      return ok(id, {});
    case "tools/list":
      return ok(id, {
        tools: tools.map((t) => ({
          name: t.name,
          title: t.title,
          description: t.description,
          inputSchema: t.inputSchema,
          annotations: { readOnlyHint: true, openWorldHint: false },
        })),
      });
    case "tools/call": {
      const tool = tools.find((t) => t.name === params.name);
      if (!tool) return fail(id, -32602, `Unknown tool: ${String(params.name)}`);
      const args = isObj(params.arguments) ? params.arguments : {};
      try {
        const res = await tool.run(args, caller);
        if ("error" in res) return ok(id, { content: [{ type: "text", text: res.error }], isError: true });
        return ok(id, { content: [{ type: "text", text: JSON.stringify(res.data, null, 2) }], structuredContent: res.data });
      } catch (err) {
        console.error(`MCP: tool ${tool.name} mislukt`, err);
        return ok(id, { content: [{ type: "text", text: "Er ging iets mis bij Publito. Probeer het later opnieuw." }], isError: true });
      }
    }
    // Lege lijsten voor wat we (nog) niet aanbieden, zodat clients niet struikelen.
    case "resources/list":
      return ok(id, { resources: [] });
    case "prompts/list":
      return ok(id, { prompts: [] });
    default:
      return fail(id, -32601, `Method not found: ${req.method}`);
  }
}

/** Een POST-body: één bericht of een lijst (batch). Null = alleen notificaties. */
export async function handleBody(body: unknown, caller: McpCaller): Promise<RpcResponse | RpcResponse[] | null> {
  if (Array.isArray(body)) {
    if (body.length === 0 || body.length > 20) return fail(null, -32600, "Invalid Request");
    const out = (await Promise.all(body.map((m) => handleRpc(m, caller)))).filter((r): r is RpcResponse => r !== null);
    return out.length ? out : null;
  }
  return handleRpc(body, caller);
}
