import health from "../api/health.js";
import feedback from "../api/feedback.js";

// Expose the same read/status and feedback handlers during local development.
export function localSupportApi(env) {
  const handlers = new Map([["/api/health", health], ["/api/feedback", feedback]]);
  const configure = (server) => {
    for (const [key, value] of Object.entries(env)) {
      if (process.env[key] === undefined) process.env[key] = value;
    }
    server.middlewares.use(async (req, res, next) => {
      const path = new URL(req.url || "/", "http://localhost").pathname;
      const handler = handlers.get(path);
      if (!handler) return next();
      res.status = (code) => { res.statusCode = code; return res; };
      res.json = (payload) => {
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.end(JSON.stringify(payload));
      };
      try {
        if (req.method === "POST") {
          const chunks = [];
          let bytes = 0;
          for await (const chunk of req) {
            bytes += chunk.length;
            if (bytes > 16_384) return res.status(413).json({ error: "Request too large" });
            chunks.push(chunk);
          }
          req.body = Buffer.concat(chunks).toString("utf8");
        }
        await handler(req, res);
      } catch {
        if (!res.headersSent) res.status(500).json({ error: "Service unavailable" });
        else res.end();
      }
    });
  };
  return { name: "local-support-api", configureServer: configure, configurePreviewServer: configure };
}
