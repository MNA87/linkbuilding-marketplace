import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { handleBody, handleRpc } from "./protocol";
import { generateApiKey, hashApiKey, keyFromHeader } from "./apiKeys";
import type { ToolDef } from "./tools";

const caller = { keyId: "k1", userId: "u1", companyId: null, locale: "nl" as const };
const echo: ToolDef = {
  name: "echo",
  title: "Echo",
  description: "test",
  inputSchema: { type: "object" },
  run: async (args) => (args.fail ? { error: "nee" } : { data: { got: args } }),
};

describe("MCP protocol", () => {
  it("initialize: kiest een ondersteunde versie", async () => {
    const r = (await handleRpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } }, caller)) as {
      result: { protocolVersion: string; capabilities: unknown; serverInfo: { name: string } };
    };
    expect(r.result.protocolVersion).toBe("2025-06-18");
    expect(r.result.serverInfo.name).toBe("publito");
    const r2 = (await handleRpc({ jsonrpc: "2.0", id: 2, method: "initialize", params: { protocolVersion: "1999-01-01" } }, caller)) as {
      result: { protocolVersion: string };
    };
    expect(r2.result.protocolVersion).toBe("2025-11-25");
  });

  it("notificaties krijgen geen antwoord", async () => {
    expect(await handleRpc({ jsonrpc: "2.0", method: "notifications/initialized" }, caller)).toBeNull();
    expect(await handleBody([{ jsonrpc: "2.0", method: "notifications/initialized" }], caller)).toBeNull();
  });

  it("tools/list en tools/call", async () => {
    const list = (await handleRpc({ jsonrpc: "2.0", id: 3, method: "tools/list" }, caller, [echo])) as {
      result: { tools: { name: string; annotations: { readOnlyHint: boolean } }[] };
    };
    expect(list.result.tools.map((t) => t.name)).toEqual(["echo"]);
    expect(list.result.tools[0].annotations.readOnlyHint).toBe(true);

    const call = (await handleRpc({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "echo", arguments: { a: 1 } } }, caller, [echo])) as {
      result: { content: { text: string }[]; structuredContent: unknown };
    };
    expect(call.result.structuredContent).toEqual({ got: { a: 1 } });
    expect(JSON.parse(call.result.content[0].text)).toEqual({ got: { a: 1 } });

    const err = (await handleRpc({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "echo", arguments: { fail: true } } }, caller, [echo])) as {
      result: { isError: boolean };
    };
    expect(err.result.isError).toBe(true);

    const unknown = (await handleRpc({ jsonrpc: "2.0", id: 6, method: "tools/call", params: { name: "nope" } }, caller, [echo])) as {
      error: { code: number };
    };
    expect(unknown.error.code).toBe(-32602);
  });

  it("onbekende methode en ongeldige berichten", async () => {
    expect(((await handleRpc({ jsonrpc: "2.0", id: 7, method: "x/y" }, caller)) as { error: { code: number } }).error.code).toBe(-32601);
    expect(((await handleRpc("hallo", caller)) as { error: { code: number } }).error.code).toBe(-32600);
    expect(((await handleBody([], caller)) as { error: { code: number } }).error.code).toBe(-32600);
  });
});

describe("MCP-sleutels", () => {
  it("maakt sleutels die de header-check herkent", () => {
    const { key, prefix, hash } = generateApiKey();
    expect(key).toMatch(/^pub_[A-Za-z0-9_-]{43}$/);
    expect(prefix).toBe(key.slice(0, 8));
    expect(hash).toBe(hashApiKey(key));
    expect(hash).not.toContain(key);
    expect(keyFromHeader(`Bearer ${key}`)).toBe(key);
    expect(keyFromHeader(key)).toBe(key);
    expect(keyFromHeader("Bearer pub_kort")).toBeNull();
    expect(keyFromHeader(null)).toBeNull();
  });
});
