import assert from "node:assert/strict";
import { test } from "node:test";

import {
    createRoom,
    getRoom,
    getRoomRecord,
    joinRoom,
    leaveParticipant,
    reapIdleRooms,
    setParticipantConnection,
    updateParticipant,
} from "../src/services/rooms/room-manager.js";
import { participant } from "./helpers.js";

test("the creator is admin and tokens never appear in the room snapshot", () => {
    const { room, self, participantToken } = createRoom(participant());
    assert.equal(self.isAdmin, true);
    assert.equal(room.adminParticipantId, self.id);
    assert.equal(JSON.stringify(getRoom(room.roomCode)).includes(participantToken), false);
});

test("room codes are matched case-insensitively", () => {
    const { room } = createRoom(participant());
    assert.equal(getRoom(` ${room.roomCode.toLowerCase()} `).roomCode, room.roomCode);
});

test("a sixth participant is rejected", () => {
    const { room } = createRoom(participant());
    for (let i = 0; i < 4; i++) joinRoom(room.roomCode, participant());
    assert.throws(() => joinRoom(room.roomCode, participant()), { statusCode: 409 });
});

test("a participant cannot be changed with another participant's token", () => {
    const host = createRoom(participant());
    const guest = joinRoom(host.room.roomCode, participant({ displayName: "Ravi" }));
    assert.throws(
        () => updateParticipant({
            roomCode: host.room.roomCode,
            participantId: host.self.id,
            token: guest.participantToken,
            changes: { displayName: "Hijacked" },
        }),
        { statusCode: 403 }
    );
});

test("admin passes on when the admin leaves, and the last leave deletes the room", () => {
    const host = createRoom(participant());
    const guest = joinRoom(host.room.roomCode, participant({ displayName: "Ravi" }));
    const code = host.room.roomCode;

    leaveParticipant({ roomCode: code, participantId: host.self.id, token: host.participantToken });
    assert.equal(getRoom(code).adminParticipantId, guest.self.id);

    const last = leaveParticipant({
        roomCode: code, participantId: guest.self.id, token: guest.participantToken,
    });
    assert.equal(last.roomDeleted, true);
    assert.equal(getRoomRecord(code), null);
});

test("idle rooms are reaped, connected rooms are kept", () => {
    const abandoned = createRoom(participant()).room.roomCode;
    const live = createRoom(participant());
    setParticipantConnection(live.room.roomCode, live.self.id, true, {});

    const later = Date.now() + 60 * 60 * 1000;
    assert.equal(reapIdleRooms({ now: Date.now(), idleMs: 30 * 60 * 1000 }).includes(abandoned), false);

    const reaped = reapIdleRooms({ now: later, idleMs: 30 * 60 * 1000 });
    assert.equal(reaped.includes(abandoned), true);
    assert.equal(reaped.includes(live.room.roomCode), false);
    assert.equal(getRoomRecord(abandoned), null);
});

test("the idle clock restarts when the last participant disconnects", t => {
    t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
    const { room, self } = createRoom(participant());
    const idleMs = 30 * 60 * 1000;

    setParticipantConnection(room.roomCode, self.id, true, {});
    t.mock.timers.tick(2 * idleMs);
    setParticipantConnection(room.roomCode, self.id, false);

    assert.equal(
        reapIdleRooms({ idleMs }).includes(room.roomCode),
        false,
        "a long call followed by a brief disconnect must not delete the room"
    );

    t.mock.timers.tick(idleMs);
    assert.equal(reapIdleRooms({ idleMs }).includes(room.roomCode), true);
});
