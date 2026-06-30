import "dotenv/config";
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import incidentRoutes from "./src/server/routes/incidentRoutes.js";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON and URLencoded parsers with generous limits for image uploads
  app.use(express.json({ limit: "15mb" }));
  app.use(express.urlencoded({ extended: true, limit: "15mb" }));

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "healthy", timestamp: new Date().toISOString() });
  });

  // Attach incident tracking and simulation routes
  app.use("/api", incidentRoutes);

  // Serve static assets or mount Vite middleware depending on environment
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting full-stack dev server with live Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving compiled production assets...");
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`====================================================`);
    console.log(` NeerVayu Environmental Analytics API is Active!     `);
    console.log(` Running on: http://0.0.0.0:${PORT}                 `);
    console.log(`====================================================`);
  });
}

startServer().catch((error) => {
  console.error("Critical error while starting Express server:", error);
  process.exit(1);
});
