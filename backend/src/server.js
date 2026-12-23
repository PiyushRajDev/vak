import "dotenv/config";
import { createServer } from "node:http";
import app from "./app.js";
import { reapIdleRooms } from "./services/rooms/room-manager.js";
import { attachWebSockets } from "./ws.js";

const PORT = process.env.PORT || 8000;
const ROOM_IDLE_MS = 30 * 60 * 1000;
const REAP_INTERVAL_MS = 5 * 60 * 1000;

const server = createServer(app);

attachWebSockets(server);

setInterval(() => {
  const reaped = reapIdleRooms({ idleMs: ROOM_IDLE_MS });
  if (reaped.length > 0) {
    console.log(`[ROOM] Removed ${reaped.length} idle room(s)`);
  }
}, REAP_INTERVAL_MS).unref();

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Vāk backend running on http://0.0.0.0:${PORT}`);
});
