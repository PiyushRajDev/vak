import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import { createApp } from "../src/app.js";
import { listen, participant } from "./helpers.js";

let running;
before(async () => { running = await listen(createApp({ roomLimit: 5 })); });
after(() => running.close());

const post = (path, body) => fetch(`${running.http}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
});

test("unsupported languages are rejected with 400", async () => {
    const response = await post("/api/rooms", participant({ spokenLanguage: "fr-FR" }));
    assert.equal(response.status, 400);
});

test("creating and joining rooms is rate limited per client", async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) {
        statuses.push((await post("/api/rooms/ZZZZZZ/join", participant())).status);
    }
    assert.equal(statuses.at(0), 404);
    assert.equal(statuses.at(-1), 429, `got ${statuses}`);
});

test("reading a room is not caught by the create/join limit", async () => {
    const response = await fetch(`${running.http}/api/rooms/ZZZZZZ`);
    assert.equal(response.status, 404);
});

test("clients behind the proxy are limited separately", async () => {
    const join = ip => fetch(`${running.http}/api/rooms/ZZZZZZ/join`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": ip },
        body: JSON.stringify(participant()),
    });
    for (let i = 0; i < 6; i++) await join("203.0.113.1");
    assert.equal((await join("203.0.113.1")).status, 429);
    assert.equal((await join("203.0.113.2")).status, 404);
});
