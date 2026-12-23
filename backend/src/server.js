
import "dotenv/config";
import { createServer } from "node:http";
import app from "./app.js";
import { attachWebSockets } from "./ws.js";

const PORT = process.env.PORT || 8000;

const server = createServer(app);

attachWebSockets(server);

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Vāk backend running on http://0.0.0.0:${PORT}`);
});
