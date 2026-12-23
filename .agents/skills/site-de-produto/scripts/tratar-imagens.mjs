#!/usr/bin/env node
/* Site de Produto — trata as imagens geradas para o site
 * © 2026 Enzo Barbatto — Sparo Automações. Uso conforme LICENCA.md.
 *
 * O que faz:
 *   1. Recorta a sobra transparente de cada PNG.
 *   2. Põe TODOS os produtos na mesma tela (mesma largura, mesma base), pra
 *      trocar de variante (e de aberto pra fechado) sem o produto pular.
 *   3. Reduz o resto (ingredientes, objetos) e salva tudo em WebP leve.
 *   4. Fotos de fundo opaco (.jpg) viram WebP de no máximo 1920 px.
 *   5. Monta folhas de contato pra conferir tudo a olho antes de montar o site.
 *   6. Avisa quando acha "névoa": pixels quase invisíveis que o modelo deixa
 *      perto das bordas e que bagunçam a medida do produto.
 *
 * Uso:
 *   node tratar-imagens.mjs <pasta-do-site>                lê <pasta>/assets, escreve <pasta>/img e <pasta>/_conferir
 *   node tratar-imagens.mjs <pasta-do-site> --config tratar.json
 *   node tratar-imagens.mjs --entrada <pasta> --saida <pasta> --folhas <pasta> [--config tratar.json]
 *
 * Precisa do pacote sharp: na pasta do site, rode  npm i sharp
 *
 * tratar.json (tudo opcional; estes são os padrões):
 *   {
 *     "produtos": ["produto-"],          prefixos dos arquivos que são o produto
 *     "tela": [1000, 1320],              tamanho da tela comum dos produtos (largura x altura)
 *     "larguraProduto": 834,             largura que o produto ocupa nessa tela
 *     "medida": "largura",               "largura" (mesma embalagem em variantes) ou "altura" (embalagens diferentes)
 *     "base": 192,                       espaço livre embaixo do produto (todos pousam na mesma linha)
 *     "corteProduto": 128,               corte de transparência pra medir o produto (alto = ignora a névoa)
 *     "corte": 12,                       corte pros outros recortes (baixo = não come borda macia, como mel ou fumaça)
 *     "ladoPadrao": 640,                 maior lado dos outros recortes
 *     "lado": { "splash": 1500 },        maior lado de arquivos específicos
 *     "mesmoRecorte": { "colher-vazia": "colher" },   usa a caixa de outro arquivo (pra um trocar pelo outro sem pular)
 *     "renomear": { "produto-a-limpo": "produto-a" },
 *     "ignorar": ["produto-a"],          não processa (ex.: versão substituída pela "limpa")
 *     "qualidade": 88,
 *     "fundoFolha": "#1b1b1b"            cor de fundo das folhas de contato (use a cor do site)
 *   }
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

/* ---------- argumentos ---------- */
const args = process.argv.slice(2);
function opcao(nome) {
  const i = args.indexOf("--" + nome);
  return i >= 0 && args[i + 1] ? args[i + 1] : null;
}
const pastaSite = args[0] && !args[0].startsWith("--") ? path.resolve(args[0]) : null;
const entrada = path.resolve(opcao("entrada") ?? (pastaSite ? path.join(pastaSite, "assets") : "assets"));
const saida = path.resolve(opcao("saida") ?? (pastaSite ? path.join(pastaSite, "img") : "img"));
const folhas = path.resolve(opcao("folhas") ?? (pastaSite ? path.join(pastaSite, "_conferir") : "_conferir"));
const arquivoConfig = opcao("config");

const PADRAO = {
  produtos: ["produto-"],
  tela: [1000, 1320],
  larguraProduto: 834,
  medida: "largura",
  base: 192,
  corteProduto: 128,
  corte: 12,
  ladoPadrao: 640,
  lado: {},
  mesmoRecorte: {},
  renomear: {},
  ignorar: [],
  qualidade: 88,
  fundoFolha: "#1b1b1b",
};
const cfg = { ...PADRAO, ...(arquivoConfig ? JSON.parse(fs.readFileSync(path.resolve(arquivoConfig), "utf8")) : {}) };

/* ---------- sharp ---------- */
function carregarSharp() {
  const aqui = path.dirname(fileURLToPath(import.meta.url));
  for (const base of [process.cwd(), pastaSite, aqui].filter(Boolean)) {
    try { return createRequire(path.join(base, "_.js"))("sharp"); } catch {}
  }
  return null;
}
const sharp = carregarSharp();
if (!sharp) {
  console.error("Falta o pacote sharp (trata as imagens). Na pasta do site, rode:  npm i sharp");
  process.exit(1);
}

if (!fs.existsSync(entrada)) {
  console.error(`Não achei a pasta de entrada: ${entrada}`);
  process.exit(1);
}
fs.mkdirSync(saida, { recursive: true });
fs.mkdirSync(folhas, { recursive: true });

/* ---------- medidas ---------- */
// lê a imagem uma vez e devolve a caixa (onde há pixel com alfa acima do corte)
async function lerAlfa(arq) {
  const { data, info } = await sharp(arq).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height, c: info.channels };
}
function caixa({ data, w, h, c }, corte) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    const linha = y * w * c;
    for (let x = 0; x < w; x++) {
      if (data[linha + x * c + 3] > corte) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
  }
  return x1 < 0 ? null : { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}
// névoa: a caixa com corte baixo é bem maior que a caixa com corte alto
function nevoa(a, b) {
  if (!a || !b) return null;
  const dx = a.width - b.width, dy = a.height - b.height;
  const pct = Math.max(dx / b.width, dy / b.height);
  return pct > 0.02 ? { dx, dy, pct: Math.round(pct * 100) } : null;
}

const ehProduto = (nome) => cfg.produtos.some((p) => nome.startsWith(p));
const nomeFinal = (nome) => cfg.renomear[nome] ?? nome;

/* ---------- 1. PNGs ---------- */
const pngs = fs.readdirSync(entrada).filter((f) => f.toLowerCase().endsWith(".png") && !f.startsWith("_")).sort();
const produtos = [];
const outros = [];
const avisos = [];

// se "produto-a-limpo" vira "produto-a", o "produto-a" original sai da fila (senão um sobrescreve o outro)
const nomesPng = new Set(pngs.map((f) => path.basename(f, ".png")));
const substituidos = new Set(Object.entries(cfg.renomear).filter(([de]) => nomesPng.has(de)).map(([, para]) => para));

for (const arquivo of pngs) {
  const nome = path.basename(arquivo, ".png");
  if (cfg.ignorar.includes(nome)) continue;
  if (substituidos.has(nome) && !cfg.renomear[nome]) { avisos.push(`${nome}: substituído pela versão renomeada (${Object.keys(cfg.renomear).find((k) => cfg.renomear[k] === nome)})`); continue; }
  const caminho = path.join(entrada, arquivo);
  const alfa = await lerAlfa(caminho);
  const cxBaixa = caixa(alfa, cfg.corte);
  const cxAlta = caixa(alfa, cfg.corteProduto);
  if (!cxBaixa) { avisos.push(`${nome}: imagem vazia (tudo transparente)`); continue; }
  const n = nevoa(cxBaixa, cxAlta);

  if (ehProduto(nome)) {
    if (n) avisos.push(`${nome}: névoa nas bordas (+${n.dx}px na largura, +${n.dy}px na altura, ${n.pct}%). Medido com corte ${cfg.corteProduto}, então não atrapalha.`);
    produtos.push({ nome, final: nomeFinal(nome), caminho, cx: cxAlta });
  } else {
    let cx = cxBaixa;
    const par = cfg.mesmoRecorte[nome];
    if (par && fs.existsSync(path.join(entrada, par + ".png"))) {
      cx = caixa(await lerAlfa(path.join(entrada, par + ".png")), cfg.corte) ?? cx;
    }
    if (n && n.pct > 10) avisos.push(`${nome}: névoa grande nas bordas (${n.pct}%). Se o recorte sair com sobra, ponha "corte": 60 no tratar.json.`);
    outros.push({ nome, final: nomeFinal(nome), caminho, cx });
  }
}

// produtos: mesma escala-alvo, mesma tela, mesma base. A tela cresce se algum produto não couber.
const feitos = { produtos: [], outros: [], fotos: [] };
if (produtos.length) {
  const [W, H0] = cfg.tela;
  const alvo = cfg.larguraProduto;
  const medidos = produtos.map((p) => {
    const esc = cfg.medida === "altura" ? (H0 - cfg.base - 40) / p.cx.height : alvo / p.cx.width;
    let w = Math.round(p.cx.width * esc), h = Math.round(p.cx.height * esc);
    if (w > W) { const k = W / w; w = W; h = Math.round(h * k); }
    return { ...p, w, h };
  });
  const H = Math.max(H0, ...medidos.map((p) => p.h + cfg.base + 20));
  if (H > H0) avisos.push(`Produtos: a tela cresceu de ${W}x${H0} pra ${W}x${H} pra caber o mais alto. Use essa proporção (${W} / ${H}) no site.`);
  for (const p of medidos) {
    const recorte = await sharp(p.caminho).extract(p.cx).resize(p.w, p.h, { kernel: "lanczos3" }).png().toBuffer();
    const destino = path.join(saida, p.final + ".webp");
    await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: recorte, left: Math.round((W - p.w) / 2), top: H - cfg.base - p.h }])
      .webp({ quality: cfg.qualidade, effort: 6 })
      .toFile(destino);
    feitos.produtos.push({ nome: p.final, destino });
    console.log(`${p.final}: ${W}x${H} (produto ${p.w}x${p.h})  ${Math.round(fs.statSync(destino).size / 1024)} KB`);
  }
}

for (const o of outros) {
  const lado = cfg.lado[o.final] ?? cfg.lado[o.nome] ?? cfg.ladoPadrao;
  const esc = Math.min(1, lado / Math.max(o.cx.width, o.cx.height));
  const w = Math.max(1, Math.round(o.cx.width * esc)), h = Math.max(1, Math.round(o.cx.height * esc));
  const destino = path.join(saida, o.final + ".webp");
  await sharp(o.caminho).extract(o.cx).resize(w, h, { kernel: "lanczos3" }).webp({ quality: cfg.qualidade, effort: 6 }).toFile(destino);
  feitos.outros.push({ nome: o.final, destino });
  console.log(`${o.final}: ${w}x${h}  ${Math.round(fs.statSync(destino).size / 1024)} KB`);
}

/* ---------- 2. fotos opacas ---------- */
const jpgs = fs.readdirSync(entrada).filter((f) => /\.(jpe?g)$/i.test(f) && !f.startsWith("_")).sort();
for (const arquivo of jpgs) {
  const nome = nomeFinal(arquivo.replace(/\.(jpe?g)$/i, ""));
  if (cfg.ignorar.includes(nome)) continue;
  const destino = path.join(saida, nome + ".webp");
  const info = await sharp(path.join(entrada, arquivo))
    .resize(1920, 1920, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82, effort: 6 })
    .toFile(destino);
  feitos.fotos.push({ nome, destino });
  console.log(`${nome}: ${info.width}x${info.height}  ${Math.round(fs.statSync(destino).size / 1024)} KB`);
}

/* ---------- 3. folhas de contato ---------- */
function corHex(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex) ?? [null, "1b1b1b"];
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, alpha: 1 };
}
async function folha(itens, nome, colunas, cw, ch) {
  if (!itens.length) return;
  const linhas = Math.ceil(itens.length / colunas);
  const pecas = [];
  for (let i = 0; i < itens.length; i++) {
    const mini = await sharp(itens[i].destino).resize(cw - 24, ch - 24, { fit: "inside" }).png().toBuffer({ resolveWithObject: true });
    pecas.push({
      input: mini.data,
      left: (i % colunas) * cw + Math.round((cw - mini.info.width) / 2),
      top: Math.floor(i / colunas) * ch + Math.round((ch - mini.info.height) / 2),
    });
  }
  const destino = path.join(folhas, nome);
  await sharp({ create: { width: colunas * cw, height: linhas * ch, channels: 3, background: corHex(cfg.fundoFolha) } })
    .composite(pecas).jpeg({ quality: 86 }).toFile(destino);
  console.log(`folha de contato: ${destino}`);
}
await folha(feitos.produtos, "folha-produtos.jpg", 6, 300, 400);
await folha(feitos.outros, "folha-recortes.jpg", 4, 400, 320);
await folha(feitos.fotos, "folha-fotos.jpg", 2, 800, 460);

if (avisos.length) {
  console.log("\nAvisos:");
  avisos.forEach((a) => console.log("  - " + a));
}
console.log(`\n${feitos.produtos.length} produto(s), ${feitos.outros.length} recorte(s), ${feitos.fotos.length} foto(s) em ${saida}`);
console.log("Abra as folhas de contato e confira a olho: produtos alinhados, nada cortado, nenhum selo ou texto inventado.");
