import { describe, expect, it } from "vitest";
import { PublicApiError } from "@/lib/api-errors";
import { readJsonBody } from "@/lib/http";

async function expectPublicError(request: Request, status: number) {
  try {
    await readJsonBody(request);
    throw new Error("Expected readJsonBody to reject.");
  } catch (error) {
    expect(error).toBeInstanceOf(PublicApiError);
    expect((error as PublicApiError).status).toBe(status);
  }
}

describe("bounded JSON request parsing", () => {
  it("requires application/json", async () => {
    await expectPublicError(new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "{}",
    }), 415);
  });

  it("accepts JSON content type parameters", async () => {
    const value = await readJsonBody(new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ ok: true }),
    }));
    expect(value).toEqual({ ok: true });
  });

  it("rejects an oversized streamed body without Content-Length", async () => {
    await expectPublicError(new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ value: "x".repeat(20_001) }),
    }), 413);
  });
});
