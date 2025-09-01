// src/server/metricsServer.ts
import express, { type Request, type Response } from "express";
import { register } from "../support/metrics.ts";

const port = 9464;
const METRICS_FLAG = "__cucumber_metrics_server_started__";

if (!(globalThis as any)[METRICS_FLAG]) {
  const app = express();

  app.get("/metrics", async (_req: Request, res: Response) => {
    try {
      const body = await register.metrics(); // prom-client returns string
      res
        .type(register.contentType)          // sets Content-Type
        .set("Cache-Control", "no-store")    // optional: avoid caching
        .send(body);                         // <-- use send(), not end()
    } catch (e) {
      res.status(500).send("metrics unavailable");
    }
  });

  app.listen(port, () => {
    console.log(`Prometheus metrics available at http://localhost:${port}/metrics`);
  });

  (globalThis as any)[METRICS_FLAG] = true;
}
