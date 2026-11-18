import { test } from "node:test";
import assert from "node:assert/strict";
import { api, ApiError, API_URL } from "../lib/api.js";

test("login preserves the configured API, request metadata and response envelope", async (t) => {
  const payload = { success: true, data: { user: { id: 4, role: "BUSINESS" } } };
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, `${API_URL}/api/auth/login`);
    assert.equal(options.method, "POST");
    assert.equal(options.headers["Content-Type"], "application/json");
    assert.equal(options.headers.Authorization, undefined);
    return Response.json(payload);
  });
  assert.deepEqual(await api.post("/api/auth/login", { email: "test@example.com" }, { auth: false }), payload);
});

test("a stalled connection rejects with a readable timeout instead of waiting forever", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  t.mock.method(globalThis, "fetch", (_url, options) => {
    assert.ok(options.signal, "requests must be cancellable");
    return new Promise((_resolve, reject) => {
      options.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    });
  });
  const result = assert.rejects(api.post("/api/auth/login", {}, { auth: false, timeoutMs: 100 }),
    (error) => error instanceof ApiError && error.status === 408 && /quá lâu/.test(error.message));
  t.mock.timers.tick(101);
  await result;
});

test("the timeout also covers a response whose JSON body never finishes", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    assert.ok(options.signal, "body parsing must be cancellable");
    return {
      ok: true, headers: new Headers({ "content-type": "application/json" }),
      json: () => new Promise((_resolve, reject) => {
        options.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      }),
    };
  });
  const result = assert.rejects(api.post("/api/auth/login", {}, { auth: false, timeoutMs: 100 }),
    (error) => error instanceof ApiError && error.status === 408);
  await Promise.resolve();
  await Promise.resolve();
  t.mock.timers.tick(101);
  await result;
});

test("a wrong password keeps the server's error and status", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ error: "Sai email hoặc mật khẩu" }, { status: 401 }));
  await assert.rejects(api.post("/api/auth/login", {}, { auth: false }),
    (error) => error instanceof ApiError && error.status === 401 && error.message === "Sai email hoặc mật khẩu");
});

test("an unavailable API produces a Vietnamese connection error", async (t) => {
  t.mock.method(globalThis, "fetch", async () => { throw new TypeError("Failed to fetch"); });
  await assert.rejects(api.post("/api/auth/login", {}, { auth: false }),
    (error) => error instanceof ApiError && error.status === 0 && /kết nối/.test(error.message));
});
