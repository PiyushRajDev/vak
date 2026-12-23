import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import app from "../src/app.js";
import { createRoom, getRoom, joinRoom } from "../src/services/rooms/room-manager.js";
import { attachWebSockets } from "../src/ws.js";
import { connectClient, listen, participant } from "./helpers.js";

let running;
before(async () => { running = await listen(app, attachWebSockets); });
after(() => running.close());

async function join(session, roomCode) {
    const client = connectClient(`${running.ws}/ws/room`);
    await client.opened;
    const joined = client.next("room_joined");
    client.send({
        type: "auth",
        roomCode,
        participantId: session.self.id,
        token: session.participantToken,
    });
    await joined;
    return client;
}

test("a wrong token is refused", async () => {
    const host = createRoom(participant());
    const client = connectClient(`${running.ws}/ws/room`);
    await client.opened;
    const refused = client.next("auth_error");
    client.send({ type: "auth", roomCode: host.room.roomCode, participantId: host.self.id, token: "nope" });
    assert.equal((await refused).message, "Invalid participant token");
});

test("a guest cannot remove the admin, and the admin can remove a guest", async () => {
    const host = createRoom(participant());
    const code = host.room.roomCode;
    const guest = joinRoom(code, participant({ displayName: "Ravi" }));
    const hostClient = await join(host, code);
    const guestClient = await join(guest, code);

    const denied = guestClient.next("error");
    guestClient.send({ type: "remove_participant", targetParticipantId: host.self.id });
    assert.match((await denied).message, /Only the room admin/);

    const removed = guestClient.next("removed_from_room");
    hostClient.send({ type: "remove_participant", targetParticipantId: guest.self.id });
    await removed;
    assert.deepEqual(getRoom(code).participants.map(p => p.id), [host.self.id]);
    hostClient.ws.terminate();
});
