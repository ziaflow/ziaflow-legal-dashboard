import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { dirname, resolve, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4180);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/api/release" && req.method === "POST") {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 250000) {
          res.writeHead(413);
          res.end();
          return;
        }
        chunks.push(chunk);
      }
      const { release } = await import("./release.js");
      const [status, result] = release(
        JSON.parse(Buffer.concat(chunks).toString()),
        process.env.ELEANOR_VANCE_RELEASE_PUBLIC_KEY,
      );
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(result));
      return;
    }
    let path = decodeURIComponent(url.pathname);
    if (path === "/") path = "/index.html";
    const publicFiles = new Set([
      "/index.html",
      "/practice.html",
      "/app.js",
      "/data.js",
      "/styles.css",
      "/favicon.png",
      "/workbench.js",
      "/workbench-data.js",
      "/workbench.css",
      "/manifest.json",
      "/assets/case-folio.png",
    ]);
    if (
      !publicFiles.has(path) &&
      !/^\/assets\/templates\/[\w .-]+\.docx$/.test(path)
    )
      throw new Error("Not found");
    const file = resolve(root, `.${path}`);
    if (!file.startsWith(root + sep)) throw new Error("Forbidden");
    const info = await stat(file);
    if (info.isDirectory()) throw new Error("Not found");
    const body = await readFile(file);
    const type =
      types[extname(file).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, {
      "Content-Type": type,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    });
    res.end(body);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
}).listen(port, "127.0.0.1", () =>
  console.log(`ZiaFlow Legal Dashboard: http://127.0.0.1:${port}`),
);
