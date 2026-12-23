import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";

import app from "../src/app.js";
import { attachWebSockets } from "../src/ws.js";
import { listen, upgradeOutcome } from "./helpers.js";

let running;

beforeEach(() => {
    delete process.env.ENABLE_STT_LAB;
    delete process.env.GNANI_API_KEY_ID;
});

afterEach(async () => {
    await running?.close();
    delete process.env.ENABLE_STT_LAB;
});

test("/ws/stt is refused by default, even without an Origin header", async () => {
    running = await listen(app, attachWebSockets);
    assert.equal(await upgradeOutcome(`${running.ws}/ws/stt?language=pa-IN`), 404);
});

test("/ws/stt can be opted into for local provider testing", async () => {
    process.env.ENABLE_STT_LAB = "1";
    running = await listen(app, attachWebSockets);
    assert.equal(await upgradeOutcome(`${running.ws}/ws/stt?language=pa-IN`), "open");
});

test("an unknown WebSocket path is refused instead of left hanging", async () => {
    running = await listen(app, attachWebSockets);
    assert.equal(await upgradeOutcome(`${running.ws}/ws/nope`), 404);
});

test("a disallowed origin cannot open the room socket", async () => {
    running = await listen(app, attachWebSockets);
    assert.equal(
        await upgradeOutcome(`${running.ws}/ws/room`, { origin: "https://evil.example" }),
        403
    );
});
