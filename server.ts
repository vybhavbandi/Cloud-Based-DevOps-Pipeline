import "dotenv/config";
import express from "express";
import path from "path";
import cors from "cors";
import { createServer as createViteServer } from "vite";
import { register, collectDefaultMetrics, Counter, Histogram } from "prom-client";

// Initialize metrics
collectDefaultMetrics();

// Mock Internal State
let infraState = {
  inputs: {
    instance_type: "t3.medium",
    region: "us-east-1",
    environment: "production"
  },
  outputs: {
    instance_id: "i-08k92jklf312",
    public_ip: "18.234.12.56",
    status: "running"
  }
};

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
  const APP_ENV = process.env.APP_ENV || "dev";
  const KEYS = {
    dev: process.env.DEV_API_KEY || "dev_default",
    prod: process.env.PROD_API_KEY || "prod_default"
  };

  // Helper to validate key based on environment
  const isValidKey = (key: string | string[] | undefined) => {
    if (!key) return false;
    const currentKey = APP_ENV === "prod" ? KEYS.prod : KEYS.dev;
    return key === currentKey || key === process.env.API_KEY;
  };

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
        env: APP_ENV
      }
    });
  });

  // System Event Log
  app.get("/api/logs", (req, res) => {
    const systemEvents = [
      { time: new Date().toLocaleTimeString(), user: "system", msg: "Kernel initialized.", color: "text-slate-500" },
      { time: new Date().toLocaleTimeString(), user: "terraform", msg: "Infrastructure state locked.", color: "text-yellow-400" },
      { time: new Date().toLocaleTimeString(), user: "prometheus", msg: "Scraping cycle started.", color: "text-[#00FF9C]" },
    ];
    res.json(systemEvents);
  });

  app.get("/metrics", async (req, res) => {
    try {
      res.set("Content-Type", register.contentType);
      res.end(await register.metrics());
    } catch (ex) {
      res.status(500).end(ex);
    }
  });

  app.get("/api/env-config", (req, res) => {
    res.json({ 
      env: APP_ENV,
      status: "ACTIVE",
      region: "us-east-1"
    });
  });

  app.get("/api/users", (req, res) => {
    const providedKey = req.headers["x-api-key"];

    if (!isValidKey(providedKey)) {
      return res.status(401).json({ 
        error: "UNAUTHORIZED: Invalid or missing infrastructure credentials.",
        received: providedKey ? "***" : "none"
      });
    }

    const users = [
      { id: 1, name: "John Doe", role: "DevOps Engineer" },
      { id: 2, name: "Jane Smith", role: "SRE" },
      { id: 3, name: "Alice Johnson", role: "Cloud Architect" },
    ];
    res.json(users);
  });

  app.get("/api/infra", (req, res) => {
    const providedKey = req.headers["x-api-key"];

    if (!isValidKey(providedKey)) {
      return res.status(401).json({ error: "UNAUTHORIZED" });
    }
    res.json(infraState);
  });

  app.post("/api/infra/update", (req, res) => {
    const providedKey = req.headers["x-api-key"];

    if (!isValidKey(providedKey)) {
      return res.status(401).json({ error: "UNAUTHORIZED" });
    }

    infraState.inputs = { ...infraState.inputs, ...req.body };
    // Simulate updating outputs based on inputs
    infraState.outputs.status = "reconfiguring";
    setTimeout(() => {
      infraState.outputs.status = "running";
      infraState.outputs.public_ip = `18.234.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
    }, 2000);

    res.json({ message: "Configuration updated", data: infraState });
  });

  app.post("/api/deploy", (req, res) => {
    const providedKey = req.headers["x-api-key"];

    if (!isValidKey(providedKey)) {
      return res.status(401).json({ error: "UNAUTHORIZED" });
    }

    const deployLogs = [
      "Initializing provider plugins...",
      "Terraform has been successfully initialized!",
      "Plan: 2 to add, 1 to change, 0 to destroy.",
      "aws_instance.server: Creating...",
      "docker-compose build: Building frontend image...",
      "docker-compose up: Containers are up and running.",
      "Deployment complete: Release version v1.2.0"
    ];

    res.json({ 
      status: "success", 
      logs: deployLogs,
      timestamp: new Date().toISOString()
    });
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
