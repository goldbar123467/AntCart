// Offline launcher for an extracted Night Run build. No dependencies.
import { createServer } from "node:http";
import { hash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { extname, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const root = dirname(fileURLToPath(import.meta.url));
const files = new Map();
function register(path) {
  for (const entry of readdirSync(join(root, path), { withFileTypes: true })) {
    const key = path + "/" + entry.name;
    if (entry.isDirectory()) register(key);
    if (entry.isFile()) files.set("/" + key, join(root, key));
  }
}
register("assets");
register("audio");
files.set("/", join(root, "index.html"));
files.set("/index.html", join(root, "index.html"));
const mime = {
  ".js": "text/javascript",
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".json": "application/json",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".glb": "model/gltf-binary",
  ".ogg": "audio/ogg",
  ".mp3": "audio/mpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".wasm": "application/wasm",
  ".ktx2": "image/ktx2",
  ".txt": "text/plain",
};
const server = createServer((req, res) => {
  const key = req.url.split("?")[0];
  const file = files.get(key);
  if (!file || !["GET", "HEAD"].includes(req.method)) {
    res.writeHead(404);
    res.end();
    return;
  }
  try {
    const data = readFileSync(file);
    // Successive races reuse the same atlas, decoder and kart geometry.
    // Revalidate by content so a replacement ZIP on this port can't leave
    // old unversioned GLBs or a stale entry document in the browser.
    const tag = '"' + hash("sha256", data) + '"';
    const headers = { ETag: tag, "Cache-Control": "private, no-cache" };
    if (req.headers["if-none-match"] === tag) {
      res.writeHead(304, headers);
      res.end();
      return;
    }
    res.writeHead(200, {
      ...headers,
      "Content-Type": mime[extname(file)] || "application/octet-stream",
      "Content-Length": data.length,
    });
    res.end(req.method === "HEAD" ? undefined : data);
  } catch {
    res.writeHead(500);
    res.end();
  }
});
let port = 4291;
server.on("error", (e) => {
  if (e.code === "EADDRINUSE" && port < 4301) server.listen(++port, "127.0.0.1");
  else throw e;
});
server.on("listening", () => {
  const url = "http://127.0.0.1:" + server.address().port + "/";
  console.log(
    "AntCarts   /   Night Shift     " +
      url +
      "\nKeep this window open while racing. Press Ctrl+C to quit.",
  );
  if (!process.argv.includes("--no-open")) {
    const cmd =
      process.platform === "win32" ? "explorer.exe" : process.platform === "darwin" ? "open" : "xdg-open";
    spawn(cmd, [url], { windowsHide: true, stdio: "ignore" }).on("error", () => console.log("Open " + url));
  }
});
server.listen(port, "127.0.0.1");
