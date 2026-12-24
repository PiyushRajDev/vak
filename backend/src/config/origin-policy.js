const productionOrigins = (process.env.WEB_ORIGIN || "")
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);

export function isAllowedOrigin(origin) {
    if (!origin) return true;

    let parsed;

    try {
        parsed = new URL(origin);
    } catch {
        return false;
    }

    if (productionOrigins.includes(parsed.origin)) {
        return true;
    }

    // Localhost only during development.
    if (process.env.NODE_ENV !== "production") {
        const hostname = parsed.hostname;

        return (
            hostname === "localhost" ||
            hostname === "127.0.0.1"
        );
    }

    return false;
}
