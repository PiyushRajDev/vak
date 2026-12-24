import { createServer } from "node:http";
import { once } from "node:events";
import WebSocket from "ws";

export const participant = (overrides = {}) => ({
    displayName: "Asha",
    spokenLanguage: "hi-IN",
    preferredLanguage: "ta-IN",
    ...overrides,
});

export async function listen(app, ...attach) {
    const server = createServer(app);
    for (const fn of attach) fn(server);
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const { port } = server.address();

    return {
        server,
        http: `http://127.0.0.1:${port}`,
        ws: `ws://127.0.0.1:${port}`,
        async close() {
            server.closeAllConnections();
            server.close();
        },
    };
}

/** Resolves with the HTTP status when an upgrade is refused, or "open". */
export function upgradeOutcome(url, options = {}) {
    return new Promise((resolve, reject) => {
        const ws = new WebSocket(url, options);
        const timer = setTimeout(() => {
            ws.terminate();
            resolve("hung");
        }, 1000);
        const done = value => {
            clearTimeout(timer);
            resolve(value);
        };
        ws.on("open", () => {
            ws.terminate();
            done("open");
        });
        ws.on("unexpected-response", (_req, res) => {
            res.resume();
            done(res.statusCode);
        });
        ws.on("error", error => {
            if (error.code === "ECONNREFUSED") reject(error);
        });
    });
}

/** Collects JSON messages and lets a test wait for one of a given type. */
export function connectClient(url) {
    const ws = new WebSocket(url);
    const messages = [];
    const waiters = [];

    ws.on("message", (raw, isBinary) => {
        if (isBinary) return;
        const message = JSON.parse(raw.toString());
        messages.push(message);
        for (const waiter of [...waiters]) {
            if (waiter.type === message.type) {
                waiters.splice(waiters.indexOf(waiter), 1);
                clearTimeout(waiter.timer);
                waiter.resolve(message);
            }
        }
    });

    return {
        ws,
        messages,
        opened: once(ws, "open"),
        send: message => ws.send(JSON.stringify(message)),
        next(type, timeoutMs = 2000) {
            return new Promise((resolve, reject) => {
                const waiter = { type, resolve };
                waiter.timer = setTimeout(
                    () => reject(new Error(`Timed out waiting for "${type}"`)),
                    timeoutMs
                );
                waiters.push(waiter);
            });
        },
    };
}
