const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT) || 3000;
const page = fs.readFileSync(path.join(__dirname, "index.html"));

// Data lives in memory: it resets every time the app starts.
let items = [{ id: 1, name: "Apple", qty: 3 }];
let nextId = 2;

function send(res, status, body, type = "application/json") {
  res.writeHead(status, { "Content-Type": type });
  res.end(type === "application/json" ? JSON.stringify(body) : body);
}

function readJson(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (chunk) => (data += chunk));
    req.on("end", () => {
      try {
        resolve(JSON.parse(data || "{}"));
      } catch {
        resolve(null);
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");

  if (req.method === "GET" && url.pathname === "/health") return send(res, 200, { status: "ok", items: items.length });
  if (req.method === "GET" && url.pathname === "/") return send(res, 200, page, "text/html");

  if (url.pathname === "/api/items") {
    if (req.method === "GET") return send(res, 200, items);
    if (req.method === "POST") {
      const body = await readJson(req);
      const name = body && typeof body.name === "string" ? body.name.trim() : "";
      const qty = body && Number.isInteger(body.qty) ? body.qty : 0;
      if (!name || qty < 1) {
        return send(res, 400, { error: "name is required and qty must be a whole number of at least 1" });
      }
      const item = { id: nextId++, name, qty: 1 };
      items.push(item);
      return send(res, 201, item);
    }
  }

  const match = url.pathname.match(/^\/api\/items\/(\d+)$/);
  if (match && req.method === "DELETE") {
    const id = Number(match[1]);
    const before = items.length;
    items = items.filter((item) => item.id !== id);
    return items.length < before ? send(res, 204, "", "text/plain") : send(res, 404, { error: "not found" });
  }

  send(res, 404, { error: "not found" });
});

server.listen(PORT, () => console.log(`Listening on port ${PORT}`));
