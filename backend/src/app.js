import express from "express";
import cors from "cors";
import { rateLimit } from "express-rate-limit";

import { isAllowedOrigin } from "./config/origin-policy.js";
import roomRoutes from "./routes/rooms.js";

/**
 * @param {object} [options]
 * @param {number} [options.roomLimit] Room creates and joins allowed per client
 *   per minute. Room codes are only six characters, so this also slows down
 *   anyone trying to guess one.
 */
export function createApp({ roomLimit = 20 } = {}) {
    const app = express();

    // Number of proxies in front of the server. If it is too low, every client
    // appears to come from the proxy and they all share one rate limit. If it
    // is too high, clients can fake their address and avoid the limit.
    app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS ?? 1));

    app.use((req, _res, next) => {
        console.log(`[REQUEST] ${req.method} ${req.path}`);
        next();
    });

    app.use(cors({
        origin(origin, callback) {
            callback(null, isAllowedOrigin(origin) ? origin : false);
        },
        credentials: true,
    }));

    app.use(express.json({ limit: "10kb" }));

    const limitRooms = options => rateLimit({
        windowMs: 60_000,
        limit: roomLimit,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        message: { error: "Too many attempts. Try again in a minute." },
        ...options,
    });

    app.use(
        "/api/rooms",
        limitRooms({ skip: req => req.method !== "POST" }),
        // Lookups show who is in a room, so wrong codes are limited too. Clients
        // look up their own room often, so successful lookups do not count.
        limitRooms({ skip: req => req.method !== "GET", skipSuccessfulRequests: true }),
        roomRoutes
    );

    app.get("/", (_req, res) => {
        res.json({
            name: "Vāk",
            tagline: "Make different languages disappear.",
            message: "Welcome to Vāk API",
        });
    });

    app.get("/api/health", (_req, res) => {
        res.status(200).json({
            status: "healthy",
            service: "vaak-backend",
        });
    });

    return app;
}

export default createApp();
