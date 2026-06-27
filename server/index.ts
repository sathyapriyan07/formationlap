import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import openf1Routes from "./routes/openf1.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = parseInt(process.env.API_PORT || "3001", 10);

app.use(express.json());

app.use((_req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (_req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }
  next();
});

app.use("/api/openf1", openf1Routes);

app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Not found", data: [] });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("[Server Error]", err);
  res.status(500).json({ success: false, message: "Internal server error", data: [] });
});

app.listen(PORT, () => {
  console.log(`[Server] OpenF1 API proxy running on http://localhost:${PORT}`);
  console.log(`[Server] Proxying to ${process.env.OPENF1_BASE_URL || "https://api.openf1.org/v1"}`);
});

export default app;
