import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

process.env.WEB_ORIGIN = "https://vak.example, https://preview.vak.example";
const { isAllowedOrigin } = await import("../src/config/origin-policy.js");

afterEach(() => { delete process.env.NODE_ENV; });

test("configured origins are allowed in production, LAN and lookalikes are not", () => {
    process.env.NODE_ENV = "production";
    assert.equal(isAllowedOrigin("https://vak.example"), true);
    assert.equal(isAllowedOrigin("https://vak.example.evil.com"), false);
    assert.equal(isAllowedOrigin("http://192.168.1.40:5173"), false);
    assert.equal(isAllowedOrigin("not a url"), false);
});

test("localhost and private LAN addresses are allowed in development only", () => {
    assert.equal(isAllowedOrigin("https://localhost:5173"), true);
    assert.equal(isAllowedOrigin("https://192.168.1.40:5173"), true);
    assert.equal(isAllowedOrigin("https://172.32.0.1"), false);
});
