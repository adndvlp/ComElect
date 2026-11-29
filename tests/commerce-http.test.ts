// @vitest-environment node
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { readBody, readJSON, respond } from "@/src/commerce/http";

const schema = z.object({ value: z.number() });

describe("commerce HTTP boundaries", () => {
  it.each([
    { body: "{}", type: "text/plain", status: 415, code: "invalid_content_type" },
    { body: "{", type: "application/json", status: 400, code: "invalid_json" },
    { body: '{"value":"2"}', type: "application/json", status: 400, code: "validation_failed" },
    { body: '{"value":20}', type: "application/json", size: "50", status: 413, code: "body_too_large" },
  ])("rejects $code with a request identifier", async (fixture) => {
    const headers = new Headers({ "content-type": fixture.type });
    if (fixture.size) headers.set("content-length", fixture.size);
    const input = new Request("http://localhost/", { method: "POST", headers, body: fixture.body });
    const response = await respond(async () => Response.json(await readJSON(input, schema, 20)));
    expect(response.status).toBe(fixture.status);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toMatchObject({ code: fixture.code, requestId: expect.stringMatching(/^[0-9a-f-]{36}$/) });
  });

  it("limits streamed input even with a missing Content-Length", async () => {
    const input = new Request("http://localhost/", { method: "POST", body: "twenty bytes of input" });
    await expect(readBody(input, 10)).rejects.toMatchObject({ status: 413 });
  });

  it("returns valid data with caching disabled", async () => {
    const input = new Request("http://localhost/", {
      method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body: '{"value":20}',
    });
    const response = await respond(async () => Response.json(await readJSON(input, schema)));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ value: 20 });
  });
});
