import "dotenv/config";
import express from "express";
import path from "path";
import cors from "cors";
import { createServer as createViteServer } from "vite";
import { register, collectDefaultMetrics, Counter, Histogram } from "prom-client";

// Initialize metrics
collectDefaultMetrics();

const httpRequestsTotal = new Counter({
  name: "http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status_code"],
});

const httpRequestDurationMicroseconds = new Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code"],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10],
});

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const API_KEY = process.env.API_KEY || "default_dev_key";

  app.use(cors());
  app.use(express.json());

  // Middleware to track metrics
  app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      const duration = (Date.now() - start) / 1000;
      httpRequestsTotal.labels(req.method, req.path, res.statusCode.toString()).inc();
      httpRequestDurationMicroseconds
        .labels(req.method, req.path, res.statusCode.toString())
        .observe(duration);
    });
    next();
  });

  // API Routes
  app.get("/health", (req, res) => {
    res.json({ 
      status: "UP", 
      timestamp: new Date().toISOString(),
      config: {
        port: PORT,
        apiKeySet: API_KEY !== "default_dev_key"
      }
    });
  });

  app.get("/metrics", async (req, res) => {
    try {
      res.set("Content-Type", register.contentType);
      res.end(await register.metrics());
    } catch (ex) {
      res.status(500).end(ex);
    }
  });

  app.get("/api/users", (req, res) => {
    const users = [
      { id: 1, name: "John Doe", role: "DevOps Engineer" },
      { id: 2, name: "Jane Smith", role: "SRE" },
      { id: 3, name: "Alice Johnson", role: "Cloud Architect" },
    ];
    res.json(users);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
