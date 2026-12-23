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

    // The host terminates TLS one hop in front of us. Without this every
    // client would share the proxy's address, and one rate limit.
    app.set("trust proxy", 1);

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

    app.use("/api/rooms", rateLimit({
        windowMs: 60_000,
        limit: roomLimit,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        skip: req => req.method !== "POST",
        message: { error: "Too many attempts. Try again in a minute." },
    }), roomRoutes);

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
