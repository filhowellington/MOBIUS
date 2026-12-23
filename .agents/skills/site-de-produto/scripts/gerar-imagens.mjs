#!/usr/bin/env node
/* Site de Produto — gera imagens no Nano Banana 3 (API oficial do Google AI Studio)
 * © 2026 Enzo Barbatto — Sparo Automações. Uso conforme LICENCA.md.
 *
 * Uso:
 *   node gerar-imagens.mjs <pedidos.json>                 só SIMULA: mostra o que seria gerado (não gasta nada)
 *   node gerar-imagens.mjs <pedidos.json> --gerar         gera de verdade o que ainda falta
 *   node gerar-imagens.mjs <pedidos.json> --gerar nome1 nome2   gera (ou refaz) só esses
 *
 * Por segurança, sem --gerar o script nunca chama a API. Combine o custo com a
 * pessoa antes de rodar com --gerar.
 *
 * Arquivo de pedidos:
 *   {
 *     "saida": "assets",                 pasta onde as imagens são salvas (relativa a este arquivo)
 *     "custoPorImagem": null,            opcional: preço por imagem que VOCÊ conferiu na página de preços (ex.: 0.04)
 *     "moeda": "US$",                    opcional
 *     "simultaneas": 3,                  opcional: quantas geram ao mesmo tempo
 *     "pedidos": [ { ...pedido } ]
 *   }
 *
 * Campos de cada pedido:
 *   nome       nome do arquivo (sem extensão)
 *   prompt     texto do pedido (em inglês costuma render melhor)
 *   proporcao  "1:1", "3:4", "16:9"...           (padrão "1:1")
 *   tamanho    "1K", "2K", "4K"                   (padrão "2K")
 *   fundo      "transparent" | "opaque" | "auto"  (padrão "transparent")
 *   busca      true = deixa o modelo consultar a busca do Google (texto e imagens)
 *   refs       ["arquivo.png", ...] imagens de referência. Procuradas na pasta de saída
 *              e depois na pasta do arquivo de pedidos (ex.: "referencias/foto-oficial.jpg")
 *   pensar     "minimal" | "medium" | "high"      (padrão "medium")
 *
 * A chave: variável de ambiente AI_STUDIO_API_KEY (ou GEMINI_API_KEY), ou um
 * arquivo .env com a linha AI_STUDIO_API_KEY=sua-chave, na pasta dos pedidos ou
 * em qualquer pasta acima até a raiz do projeto (a que tem .git ou .claude).
 * A simulação diz onde achou a chave, nunca o valor.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const MODELO = "gemini-nano-banana-3";
const URL_API = "https://generativelanguage.googleapis.com/v1beta/interactions";
const REVISAO_API = "2026-05-20";
const DOC_OFICIAL = "https://ai.google.dev/gemini-api/docs";

/* ---------- argumentos ---------- */
const args = process.argv.slice(2);
const gerarDeVerdade = args.includes("--gerar");
const posicionais = args.filter((a) => !a.startsWith("--"));
const [arquivoPedidos, ...soEstes] = posicionais;
if (!arquivoPedidos) {
  console.error("Uso: node gerar-imagens.mjs <pedidos.json> [--gerar] [nomes...]");
  process.exit(1);
}

const caminhoPedidos = path.resolve(arquivoPedidos);
const pastaPedidos = path.dirname(caminhoPedidos);
const cfg = JSON.parse(fs.readFileSync(caminhoPedidos, "utf8"));
const pastaSaida = path.resolve(pastaPedidos, cfg.saida ?? ".");
if (!Array.isArray(cfg.pedidos) || !cfg.pedidos.length) {
  console.error("O arquivo de pedidos não tem a lista \"pedidos\".");
  process.exit(1);
}

/* ---------- utilidades ---------- */
// devolve { valor, origem } ou null. Nunca imprima o valor.
function lerChave() {
  for (const nome of ["AI_STUDIO_API_KEY", "GEMINI_API_KEY"]) {
    if (process.env[nome]) return { valor: process.env[nome].trim(), origem: `variável de ambiente ${nome}` };
  }
  // procura um .env subindo a partir da pasta dos pedidos e da pasta atual, até a raiz do
  // projeto (a primeira pasta com .git ou .claude). Nunca lê o .env da pasta do usuário,
  // que pode ter chaves de outros projetos.
  const casa = path.resolve(os.homedir());
  const vistos = new Set();
  for (const inicio of [pastaPedidos, process.cwd()]) {
    let dir = path.resolve(inicio);
    while (!vistos.has(dir) && dir !== casa) {
      vistos.add(dir);
      const env = path.join(dir, ".env");
      if (fs.existsSync(env)) {
        const m = fs.readFileSync(env, "utf8").match(/^\s*(?:AI_STUDIO_API_KEY|GEMINI_API_KEY)\s*[:=]\s*"?([^"\r\n]+)"?/m);
        if (m) return { valor: m[1].trim(), origem: env };
      }
      const raizDoProjeto = [".git", ".claude"].some((x) => fs.existsSync(path.join(dir, x)));
      const acima = path.dirname(dir);
      if (raizDoProjeto || acima === dir) break;
      dir = acima;
    }
  }
  return null;
}

function mime(arquivo) {
  const e = path.extname(arquivo).toLowerCase();
  return e === ".jpg" || e === ".jpeg" ? "image/jpeg" : e === ".webp" ? "image/webp" : "image/png";
}

function acharRef(ref) {
  for (const base of [pastaSaida, pastaPedidos]) {
    const arq = path.resolve(base, ref);
    if (fs.existsSync(arq)) return arq;
  }
  return null;
}

function jaExiste(nome) {
  return [".png", ".jpg"].some((ext) => fs.existsSync(path.join(pastaSaida, nome + ext)));
}

function acharImagens(no, achadas = []) {
  if (!no || typeof no !== "object") return achadas;
  if (Array.isArray(no)) { no.forEach((x) => acharImagens(x, achadas)); return achadas; }
  if (no.type === "image" && typeof no.data === "string" && no.data.length > 1000) achadas.push(no);
  for (const v of Object.values(no)) acharImagens(v, achadas);
  return achadas;
}

/* ---------- a fila ---------- */
let fila = cfg.pedidos;
if (soEstes.length) {
  const faltando = soEstes.filter((n) => !fila.some((p) => p.nome === n));
  if (faltando.length) console.log(`Aviso: não achei no arquivo os pedidos ${faltando.join(", ")}`);
  fila = fila.filter((p) => soEstes.includes(p.nome));
} else {
  fila = fila.filter((p) => !jaExiste(p.nome));
}

// referências que não existem travam o pedido antes de gastar
const semRef = [];
fila.forEach((p) => (p.refs ?? []).forEach((r) => { if (!acharRef(r)) semRef.push(`${p.nome} → ${r}`); }));

/* ---------- simulação (padrão) ---------- */
function resumo() {
  const porTamanho = {};
  fila.forEach((p) => { const t = p.tamanho ?? "2K"; porTamanho[t] = (porTamanho[t] ?? 0) + 1; });
  console.log(`${fila.length} imagem(ns) na fila → ${pastaSaida}`);
  fila.forEach((p) => {
    const extras = [p.proporcao ?? "1:1", p.tamanho ?? "2K", p.fundo ?? "transparent",
      p.busca ? "com busca" : "", p.refs?.length ? `${p.refs.length} ref.` : ""].filter(Boolean).join(", ");
    console.log(`  - ${p.nome} (${extras})`);
  });
  console.log(`Por tamanho: ${Object.entries(porTamanho).map(([t, n]) => `${n}× ${t}`).join(", ") || "nenhuma"}`);
  if (typeof cfg.custoPorImagem === "number") {
    const total = (cfg.custoPorImagem * fila.length).toFixed(2);
    console.log(`Estimativa: ${fila.length} × ${cfg.moeda ?? "US$"} ${cfg.custoPorImagem} = ${cfg.moeda ?? "US$"} ${total} (preço informado no arquivo; confira se ainda vale)`);
  } else {
    console.log("Custo: confira o preço atual por imagem na página de preços do Google AI Studio e preencha \"custoPorImagem\" no arquivo pra ver a estimativa.");
  }
  if (semRef.length) console.log(`ATENÇÃO, referência não encontrada: ${semRef.join("; ")}`);
}

const SEM_CHAVE = "Não achei a chave. Crie um arquivo .env na pasta do projeto com a linha:\nAI_STUDIO_API_KEY=sua-chave-aqui\n(a chave sai em aistudio.google.com → Get API key)";

if (!gerarDeVerdade) {
  console.log("SIMULAÇÃO (nada foi gerado, nada foi gasto)\n");
  resumo();
  const achada = lerChave(); // só diz ONDE está; o valor nunca aparece
  console.log(achada ? `Chave encontrada em: ${achada.origem}` : `\n${SEM_CHAVE}`);
  console.log("\nPra gerar de verdade, depois de combinar o custo, rode de novo com --gerar.");
  process.exit(0);
}

if (semRef.length) {
  console.error(`Parei antes de gastar: referência não encontrada (${semRef.join("; ")}).`);
  process.exit(1);
}
if (!fila.length) { console.log("Nada pra gerar: todas as imagens já existem."); process.exit(0); }

const achada = lerChave();
if (!achada) { console.error(SEM_CHAVE); process.exit(1); }
const chave = achada.valor;
fs.mkdirSync(pastaSaida, { recursive: true });

/* ---------- a chamada (formato que funcionou com Api-Revision 2026-05-20) ---------- */
async function gerar(pedido) {
  const fundo = pedido.fundo ?? "transparent";
  const input = [];
  for (const ref of pedido.refs ?? []) {
    const arq = acharRef(ref);
    input.push({ type: "image", mime_type: mime(arq), data: fs.readFileSync(arq).toString("base64") });
  }
  input.push({ type: "text", text: pedido.prompt });

  const corpo = {
    model: MODELO,
    input,
    response_format: {
      type: "image",
      background: fundo,
      mime_type: fundo === "opaque" ? "image/jpeg" : "image/png",
      aspect_ratio: pedido.proporcao ?? "1:1",
      image_size: pedido.tamanho ?? "2K",
    },
    generation_config: { thinking_level: pedido.pensar ?? "medium" },
  };
  if (pedido.busca) corpo.tools = [{ type: "google_search", search_types: ["web_search", "image_search"] }];

  const t0 = Date.now();
  const resp = await fetch(URL_API, {
    method: "POST",
    headers: { "x-goog-api-key": chave, "Content-Type": "application/json", "Api-Revision": REVISAO_API },
    body: JSON.stringify(corpo),
  });
  const texto = await resp.text();
  let json;
  try { json = JSON.parse(texto); } catch { json = null; }
  const seg = ((Date.now() - t0) / 1000).toFixed(0);

  if (!resp.ok || !json) {
    const erro = json?.error?.message ?? texto.slice(0, 400);
    return { nome: pedido.nome, ok: false, seg, status: resp.status, erro: `HTTP ${resp.status}: ${erro}` };
  }
  const imagens = acharImagens(json);
  if (!imagens.length) {
    const depura = path.join(pastaSaida, `_falha-${pedido.nome}.json`);
    fs.writeFileSync(depura, JSON.stringify(json, null, 1).slice(0, 20000));
    return { nome: pedido.nome, ok: false, seg, erro: `sem imagem na resposta (veja ${path.basename(depura)})` };
  }
  const img = imagens[imagens.length - 1]; // a última é a final (as anteriores podem ser rascunhos do "pensar")
  const ext = (img.mime_type ?? "").includes("jpeg") ? "jpg" : "png";
  const destino = path.join(pastaSaida, `${pedido.nome}.${ext}`);
  fs.writeFileSync(destino, Buffer.from(img.data, "base64"));
  const uso = json.usage ? JSON.stringify(json.usage).slice(0, 160) : "";
  return { nome: pedido.nome, ok: true, seg, arquivo: path.basename(destino), kb: Math.round(fs.statSync(destino).size / 1024), uso };
}

resumo();
console.log("");
const SIMULTANEAS = Math.max(1, Math.min(6, cfg.simultaneas ?? 3));
let i = 0, falhas = 0, parar = false, feitas = 0;
await Promise.all(Array.from({ length: SIMULTANEAS }, async () => {
  while (i < fila.length && !parar) {
    const pedido = fila[i++];
    try {
      const r = await gerar(pedido);
      if (r.ok) feitas++; else falhas++;
      console.log(r.ok ? `ok    ${r.nome} (${r.seg}s, ${r.kb} KB) ${r.uso}` : `FALHA ${r.nome} (${r.seg}s): ${r.erro}`);
      // erro de formato, chave ou endereço: não adianta insistir nos outros pedidos
      if (!r.ok && [400, 401, 403, 404].includes(r.status)) {
        parar = true;
        console.log(`\nParei a fila. Esse erro costuma ser chave errada ou mudança na API.\nConfira a documentação oficial antes de tentar de novo: ${DOC_OFICIAL}\n(modelo usado: ${MODELO}, revisão: ${REVISAO_API})`);
      }
    } catch (e) {
      falhas++;
      console.log(`FALHA ${pedido.nome}: ${e.message}`);
    }
  }
}));
console.log(`\n${feitas} gerada(s), ${falhas} falha(s).${typeof cfg.custoPorImagem === "number" ? ` Gasto estimado: ${cfg.moeda ?? "US$"} ${(cfg.custoPorImagem * feitas).toFixed(2)}.` : ""}`);
console.log("Abra cada imagem nova e confira: rótulo fiel, nenhum selo, nota ou texto inventado, nada cortado.");
process.exit(falhas ? 2 : 0);
