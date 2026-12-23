import { attachRoomSocket } from "./services/rooms/room-socket.js";
import { attachPrismaProxy } from "./services/stt/prisma-proxy.js";

/**
 * Registers every WebSocket endpoint and refuses upgrades to any other path.
 *
 * Node leaves an upgrade request open until something answers it, so without
 * the final check an unknown path would hold its socket indefinitely.
 */
export function attachWebSockets(server) {
    const paths = new Set(["/ws/room"]);
    attachRoomSocket(server);

    // /ws/stt streams straight to the paid speech provider and has no
    // participant login. Only the scripts in backend/scripts use it, so it
    // stays off unless a developer turns it on locally.
    if (process.env.ENABLE_STT_LAB === "1") {
        paths.add("/ws/stt");
        attachPrismaProxy(server);
    }

    server.on("upgrade", (request, socket) => {
        let pathname = null;

        try {
            ({ pathname } = new URL(request.url, "http://localhost"));
        } catch {
            // Falls through to the refusal below.
        }

        if (!paths.has(pathname) && !socket.destroyed) {
            socket.end("HTTP/1.1 404 Not Found\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
        }
    });
}
