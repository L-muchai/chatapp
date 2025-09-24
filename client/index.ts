import express from "express";
import { setupVite, serveStatic, log } from "./vite";

const app = express();
app.use(express.json());

(async () => {
  if (app.get("env") === "development") {
    // In development, set up Vite to serve the frontend
    await setupVite(app);
  } else {
    // In production, serve the static build files
    serveStatic(app);
  }

  const port = parseInt(process.env.PORT || "5000", 10);
  app.listen(port, "0.0.0.0", () => {
    log(`serving client on port ${port}`);
  });
})();