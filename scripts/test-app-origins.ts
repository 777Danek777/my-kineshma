import assert from "node:assert/strict";
import test from "node:test";
import { appOrigins } from "../src/lib/app-origins";

test("local aliases share the configured port and protocol", () => {
  const expected = ["http://127.0.0.1:3000", "http://localhost:3000", "http://[::1]:3000"];
  for (const origin of expected) assert.deepEqual(appOrigins(new URL(origin)), expected);
  assert.deepEqual(appOrigins(new URL("https://localhost:3443")), [
    "https://127.0.0.1:3443", "https://localhost:3443", "https://[::1]:3443",
  ]);
});

test("public installations trust only their configured origin", () => {
  for (const origin of ["https://city.example", "https://preview.trycloudflare.com", "https://localhost.evil.example", "https://127.0.0.1.evil.example"]) {
    assert.deepEqual(appOrigins(new URL(origin)), [origin]);
  }
});
