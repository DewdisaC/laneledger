const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const port = process.env.PORT || 4174;
const expenses = [];

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

function send(res, status, body, type) {
  res.writeHead(status, {
    "Content-Type": type,
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(error);
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, "", "text/plain");

  const url = new URL(req.url, `http://localhost:${port}`);

  if (req.method === "GET" && url.pathname === "/api/health") {
    return send(res, 200, JSON.stringify({ ok: true, expenses: expenses.length }), "application/json");
  }

  if (req.method === "GET" && url.pathname === "/api/expenses") {
    return send(res, 200, JSON.stringify(expenses), "application/json");
  }

  if (req.method === "POST" && url.pathname === "/api/expenses") {
    try {
      const entry = await readBody(req);
      const amount = Number(entry.amount);
      if (!entry.note || !entry.category || !Number.isFinite(amount) || amount <= 0) {
        return send(res, 400, JSON.stringify({ error: "Note, category, and a positive amount are required." }), "application/json");
      }
      const saved = {
        id: entry.id || `LL-${Date.now().toString().slice(-6)}`,
        note: String(entry.note).slice(0, 80),
        category: String(entry.category),
        amount,
        date: entry.date || new Date().toISOString().slice(0, 10),
        storedAt: new Date().toISOString()
      };
      expenses.unshift(saved);
      return send(res, 201, JSON.stringify({ ok: true, expense: saved }), "application/json");
    } catch {
      return send(res, 400, JSON.stringify({ error: "Invalid JSON." }), "application/json");
    }
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    return send(res, 405, "Method not allowed", "text/plain");
  }

  let filePath = url.pathname === "/" ? "/index.html" : url.pathname;
  if (filePath.startsWith("/backend") || filePath.startsWith("/node_modules")) {
    return send(res, 404, "Not found", "text/plain");
  }
  const safe = path.normalize(filePath).replace(/^(\.\.[/\\])+/, "");
  const full = path.join(root, safe);
  if (!full.startsWith(root)) return send(res, 403, "Forbidden", "text/plain");

  fs.readFile(full, (error, data) => {
    if (error) return send(res, 404, "Not found", "text/plain");
    const type = types[path.extname(full)] || "application/octet-stream";
    send(res, 200, data, type);
  });
});

server.listen(port, () => {
  console.log(`LaneLedger listening on http://localhost:${port}`);
});
