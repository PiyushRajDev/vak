import assert from "node:assert/strict";
import { test } from "node:test";

import {
    createTurnSender,
    groupListeners,
    MAX_LISTENER_BUFFERED_BYTES,
    sendAudioChunk,
} from "../src/services/rooms/room-voice-router.js";

const OPEN = 1;
const socket = (bufferedAmount = 0) => ({
    readyState: OPEN,
    bufferedAmount,
    sent: [],
    send(packet) { this.sent.push(packet); },
});

test("listeners sharing a language and voice share one synthesis", () => {
    const groups = groupListeners([
        { id: "a", preferredLanguage: "ta-IN", voiceId: "v" },
        { id: "b", preferredLanguage: "ta-IN", voiceId: "v" },
        { id: "c", preferredLanguage: "kn-IN", voiceId: "v" },
    ]);
    assert.deepEqual(groups.map(g => [g.language, g.participantIds]), [
        ["ta-IN", ["a", "b"]],
        ["kn-IN", ["c"]],
    ]);
});

test("audio is framed as [u32 header length][json][pcm]", () => {
    const listener = { socket: socket() };
    assert.equal(sendAudioChunk(listener, { chunkIndex: 3 }, Buffer.from([1, 2])), true);
    const packet = listener.socket.sent[0];
    const length = packet.readUInt32BE(0);
    assert.deepEqual(JSON.parse(packet.subarray(4, 4 + length)), { chunkIndex: 3 });
    assert.deepEqual([...packet.subarray(4 + length)], [1, 2]);
});

test("a listener that cannot keep up is skipped instead of buffered without limit", () => {
    const slow = { socket: socket(MAX_LISTENER_BUFFERED_BYTES + 1) };
    assert.equal(sendAudioChunk(slow, {}, Buffer.from([1, 2])), false);
    assert.equal(slow.socket.sent.length, 0);
});

test("a listener that misses a chunk gets no later chunks of that turn", () => {
    const listener = { socket: socket() };
    const other = { socket: socket() };
    const indexes = target => target.socket.sent.map(packet =>
        JSON.parse(packet.subarray(4, 4 + packet.readUInt32BE(0))).chunkIndex);
    const sendTurn = (lagsAt) => {
        const send = createTurnSender();
        for (const chunkIndex of [1, 2, 3, 4]) {
            listener.socket.bufferedAmount = chunkIndex === lagsAt ? MAX_LISTENER_BUFFERED_BYTES + 1 : 0;
            send("a", listener, { chunkIndex }, Buffer.from([1, 2]));
            send("b", other, { chunkIndex }, Buffer.from([1, 2]));
        }
    };

    // The player only plays chunks in order, so 3 and 4 would never be heard.
    sendTurn(2);
    assert.deepEqual(indexes(listener), [1]);
    assert.deepEqual(indexes(other), [1, 2, 3, 4]);

    // The next turn starts clean.
    listener.socket.sent = [];
    sendTurn(null);
    assert.deepEqual(indexes(listener), [1, 2, 3, 4]);
});
