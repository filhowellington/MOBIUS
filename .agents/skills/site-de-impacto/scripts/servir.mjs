#!/usr/bin/env node
/* Site de Impacto — prévia estática local
 * © 2026 Enzo Barbatto — Sparo Automações; adaptação para ChatGPT/Codex.
 * Uso: node servir.mjs --pasta . --porta 4600
 */
import http from "node:http";
import { readFile, realpath, stat } from "node:fs/promises";
import { extname, isAbsolute, relative, resolve, sep } from "node:path";

const args = process.argv.slice(2);
const opcao = (nome, padrao) => {
  const i = args.indexOf("--" + nome);
  if (i < 0) return padrao;
  const valor = args[i + 1];
  if (!valor || valor.startsWith("--")) throw new Error("Falta valor para --" + nome);
  return valor;
};
const pasta = await realpath(resolve(opcao("pasta", ".")));
const portaTxt = opcao("porta", "4600");
const porta = Number(portaTxt);
if (!/^\d+$/.test(portaTxt) || porta < 1 || porta > 65535) throw new Error("Porta inválida");
if (!(await stat(pasta)).isDirectory()) throw new Error("--pasta deve apontar para um diretório");

const tipos = new Map(Object.entries({
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".gif": "image/gif", ".ico": "image/x-icon", ".mp4": "video/mp4",
  ".webm": "video/webm", ".woff": "font/woff", ".woff2": "font/woff2",
  ".avif": "image/avif", ".txt": "text/plain; charset=utf-8"
}));
function publico(alvo) {
  const rel = relative(pasta, alvo);
  return Boolean(rel) && !isAbsolute(rel) && !rel.split(sep).some(p => p.startsWith("."));
}
const servidor = http.createServer(async (req, res) => {
  if (!["GET", "HEAD"].includes(req.method)) {
    res.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  let partes;
  try {
    const caminho = (req.url || "").split("?")[0];
    if (!caminho.startsWith("/")) throw new Error("URL inválida");
    partes = caminho.split("/").filter(Boolean).map(p => decodeURIComponent(p));
    if (caminho.endsWith("/")) partes.push("index.html");
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (partes.some(p => p.startsWith(".") || /[\\/:\x00-\x1f]/.test(p) || /[. ]$/.test(p))) {
    res.writeHead(403).end();
    return;
  }
  try {
    const pedido = resolve(pasta, ...partes);
    if (!publico(pedido)) return res.writeHead(403).end();
    const arquivo = await realpath(pedido);
    if (!publico(arquivo)) return res.writeHead(403).end();
    const tipo = tipos.get(extname(arquivo).toLowerCase());
    const info = await stat(arquivo);
    if (!tipo || !info.isFile()) return res.writeHead(404).end();
    const corpo = req.method === "GET" ? await readFile(arquivo) : null;
    res.writeHead(200, {
      "Content-Type": tipo, "Content-Length": corpo?.length ?? info.size,
      "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"
    }).end(corpo ?? undefined);
  } catch {
    res.writeHead(404).end();
  }
});
servidor.on("error", e => { console.error("Falha na prévia local:", e.message); process.exitCode = 1; });
servidor.listen(porta, "127.0.0.1", () => console.log("Prévia: http://127.0.0.1:" + porta));
