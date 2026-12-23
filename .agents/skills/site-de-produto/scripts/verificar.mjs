#!/usr/bin/env node
/* Site de Produto — verificador: rola a página e tira fotos pra você conferir
 * © 2026 Enzo Barbatto — Sparo Automações. Uso conforme LICENCA.md.
 *
 * Uso: node verificar.mjs --url http://localhost:4600 --saida verificacao
 * Precisa: Node 20+, Google Chrome instalado e o pacote playwright-core (na pasta do site: npm i playwright-core)
 *
 * Gera:
 *   <saida>/desktop/passo-01.png ...     a página rolando no computador (1440 x 900)
 *   <saida>/celular/passo-01.png ...     a página rolando no celular (390 x 844)
 *   <saida>/sem-texto/passo-01.png ...   computador com TODO texto apagado: o teste "sem ler"
 *   <saida>/sem-texto-celular/...        o mesmo no celular
 *   <saida>/reduzido/pagina.png          com "reduzir movimento" ligado (página inteira)
 *   <saida>/sem-js/pagina.png            sem JavaScript (página inteira)
 *   <saida>/RELATORIO.md                 problemas achados sozinho + o que conferir a olho
 *
 * Marque com data-inteiro as imagens que NUNCA podem aparecer cortadas
 * (o produto e os objetos animados). O verificador mede, em cada passo, se
 * alguma delas foi cortada por uma caixa com overflow escondido ou pela
 * lateral da tela.
 *
 * Sai com código 2 quando encontra problema automático.
 */
import { mkdir, writeFile, rm } from "node:fs/promises";
import { join, dirname } from "node:path";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
function opcao(nome, padrao) {
  const i = args.indexOf("--" + nome);
  return i >= 0 && args[i + 1] ? args[i + 1] : padrao;
}
const url = opcao("url", "http://localhost:4600");
const saida = opcao("saida", "verificacao");

const CHROMES = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  (process.env.LOCALAPPDATA || "") + "/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium-browser",
  "/usr/bin/chromium",
];
const chrome = CHROMES.find((c) => c && existsSync(c));
if (!chrome) { console.error("Chrome não encontrado. Instale o Google Chrome pra verificar."); process.exit(1); }

function carregarPlaywright() {
  for (const base of [process.cwd(), dirname(fileURLToPath(import.meta.url))]) {
    try { return createRequire(join(base, "_.js"))("playwright-core"); } catch {}
  }
  return null;
}
const playwright = carregarPlaywright();
if (!playwright) { console.error("Falta o playwright-core. Na pasta do site, rode:  npm i playwright-core"); process.exit(1); }
const { chromium } = playwright;

const problemas = [];
const avisos = [];
const passos = [];
const cortesVistos = new Set();

/* ---------- medidas feitas dentro da página ---------- */

// em cada passo: alguma imagem marcada data-inteiro está cortada?
function medirCortes() {
  const W = innerWidth, H = innerHeight;
  const achados = [];
  const nome = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.classList.length ? "." + [...el.classList].join(".") : "") +
    (el.getAttribute && el.getAttribute("src") ? `[${el.getAttribute("src").split("/").pop()}]` : "");
  document.querySelectorAll("[data-inteiro]").forEach((el) => {
    // invisível (ele ou um pai): não conta
    let opac = 1;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === "none") return;
      opac *= +s.opacity;
    }
    if (getComputedStyle(el).visibility === "hidden" || opac < 0.05) return;
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8 || r.bottom < 0 || r.top > H) return;
    let x0 = Math.max(r.left, 0), x1 = Math.min(r.right, W), y0 = r.top, y1 = r.bottom;
    let culpado = x0 > r.left || x1 < r.right ? "lateral da tela" : "";
    for (let n = el.parentElement; n && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      const cortaX = s.overflowX !== "visible", cortaY = s.overflowY !== "visible";
      if (!cortaX && !cortaY) continue;
      const c = n.getBoundingClientRect();
      if (cortaX && (c.left > x0 || c.right < x1)) { x0 = Math.max(x0, c.left); x1 = Math.min(x1, c.right); culpado = culpado || nome(n); }
      if (cortaY && (c.top > y0 || c.bottom < y1)) { y0 = Math.max(y0, c.top); y1 = Math.min(y1, c.bottom); culpado = culpado || nome(n); }
    }
    // as imagens têm margem transparente: só acusa corte maior que ela
    const perdaX = 1 - Math.max(0, x1 - x0) / r.width;
    const perdaY = 1 - Math.max(0, y1 - y0) / r.height;
    if (perdaX > 0.1 || perdaY > 0.15) achados.push(`${nome(el)} cortado ${Math.round(Math.max(perdaX, perdaY) * 100)}% por ${culpado || "?"}`);
  });
  return achados;
}

// uma vez, depois de rolar tudo
function medirGeral() {
  const largura = innerWidth;
  const estouro = document.documentElement.scrollWidth - largura;
  const culpados = [];
  if (estouro > 1) {
    document.querySelectorAll("body *").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width && r.right > largura + 1 && culpados.length < 5) culpados.push(el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : ""));
    });
  }
  const imagens = [...document.images];
  const texto = document.body.innerText || "";
  return {
    estouroLateralPx: Math.max(0, estouro),
    estouroCulpados: culpados,
    imagensQuebradas: imagens.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute("src")),
    imagensSemAlt: imagens.filter((i) => !i.hasAttribute("alt")).map((i) => i.getAttribute("src")),
    linksMortos: [...document.querySelectorAll("a[href]")].filter((a) => { const h = (a.getAttribute("href") || "").trim(); return h === "" || h === "#"; }).map((a) => (a.textContent || "").trim().slice(0, 40)),
    titulosH1: document.querySelectorAll("h1").length,
    // marcas do modelo que sobraram no que a pessoa vê (texto, título, alt, links); comentários não contam
    sobrouTroque: ([document.title, document.body.innerText,
      ...[...document.querySelectorAll("[alt],[aria-label],[title],[href],[data-item],[data-nome]")].flatMap((el) =>
        ["alt", "aria-label", "title", "href", "data-item", "data-nome"].map((a) => el.getAttribute(a) || ""))]
      .join(" ").match(/\[TROQUE\]/g) || []).length,
    linksDeExemplo: [...document.querySelectorAll("a[href*='exemplo.com']")].length,
    desenhosProvisorios: [...new Set([...document.querySelectorAll("img")].map((i) => i.getAttribute("src") || "").filter((s) => /(^|\/)(produto|extra)-\d+\.svg$/.test(s)))],
    videos: document.querySelectorAll("video").length,
    cenasPresas: document.querySelectorAll("[data-presa]").length,
    marcadosInteiro: document.querySelectorAll("[data-inteiro]").length,
    temAvisoConceito: /site conceito|não é o site oficial|nao e o site oficial/i.test(texto),
    alturaTelas: +(document.documentElement.scrollHeight / innerHeight).toFixed(1),
  };
}

const APAGA_TEXTO = `
  *, *::before, *::after { color: transparent !important; text-shadow: none !important; -webkit-text-stroke: 0 !important; caret-color: transparent !important; }
  svg text, svg tspan { fill: transparent !important; stroke: transparent !important; }
`;

/* ---------- rodadas ---------- */

async function abrir(navegador, nome, opcoes) {
  const contexto = await navegador.newContext({ deviceScaleFactor: 1, ...opcoes });
  const pagina = await contexto.newPage();
  pagina.on("console", (msg) => {
    if (msg.type() !== "error") return;
    if (String((msg.location() || {}).url || "").includes("favicon")) return;
    problemas.push(`[${nome}] erro de console: ${msg.text()}`);
  });
  pagina.on("pageerror", (err) => problemas.push(`[${nome}] erro de página: ${err.message}`));
  await pagina.goto(url, { waitUntil: "networkidle", timeout: 45000 });
  await pagina.waitForTimeout(2600); // a abertura termina
  return { contexto, pagina };
}

async function rolar(navegador, nome, largura, altura, { apagarTexto = false, medir = false } = {}) {
  const { contexto, pagina } = await abrir(navegador, nome, { viewport: { width: largura, height: altura } });
  if (apagarTexto) await pagina.addStyleTag({ content: APAGA_TEXTO });
  const dir = join(saida, nome);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const alturaTotal = await pagina.evaluate(() => document.documentElement.scrollHeight);
  const passo = Math.round(altura * 0.5); // meio passo: pega as transições no meio do caminho
  const total = Math.max(1, Math.ceil((alturaTotal - altura) / passo) + 1);
  for (let i = 0; i < total; i++) {
    await pagina.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), i * passo);
    await pagina.waitForTimeout(650);
    const num = String(i + 1).padStart(2, "0");
    await pagina.screenshot({ path: join(dir, `passo-${num}.png`) });
    if (medir) {
      for (const c of await pagina.evaluate(medirCortes)) {
        const chave = `${nome}|${c.replace(/\d+%/, "")}`;
        if (!cortesVistos.has(chave)) { cortesVistos.add(chave); problemas.push(`[${nome}] passo ${num}: ${c}`); }
      }
    }
  }
  passos.push(`${nome}: ${total} passos (${largura}x${altura})`);
  const geral = medir ? await pagina.evaluate(medirGeral) : null;
  await contexto.close();
  return geral;
}

async function paginaInteira(navegador, nome, opcoes) {
  const { contexto, pagina } = await abrir(navegador, nome, { viewport: { width: 1440, height: 900 }, ...opcoes });
  const dir = join(saida, nome);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  await pagina.screenshot({ path: join(dir, "pagina.png"), fullPage: true });
  passos.push(`${nome}: página inteira (1 imagem)`);
  await contexto.close();
}

console.log(`Verificando ${url} ...`);
const navegador = await chromium.launch({ executablePath: chrome, headless: true });
let desktop, celular;
try {
  desktop = await rolar(navegador, "desktop", 1440, 900, { medir: true });
  celular = await rolar(navegador, "celular", 390, 844, { medir: true });
  await rolar(navegador, "sem-texto", 1440, 900, { apagarTexto: true });
  await rolar(navegador, "sem-texto-celular", 390, 844, { apagarTexto: true });
  await paginaInteira(navegador, "reduzido", { reducedMotion: "reduce" });
  await paginaInteira(navegador, "sem-js", { javaScriptEnabled: false });
} finally {
  await navegador.close();
}

for (const [nome, m] of [["desktop", desktop], ["celular", celular]]) {
  if (m.estouroLateralPx > 1) problemas.push(`[${nome}] a página vaza ${m.estouroLateralPx}px pro lado (culpados: ${m.estouroCulpados.join(", ") || "?"})`);
  m.imagensQuebradas.forEach((s) => problemas.push(`[${nome}] imagem quebrada: ${s}`));
}
const g = desktop;
if (g.imagensSemAlt.length) problemas.push(`[geral] ${g.imagensSemAlt.length} imagem(ns) sem texto alternativo (alt)`);
if (g.linksMortos.length) problemas.push(`[geral] link sem destino: ${g.linksMortos.map((t) => `"${t}"`).join(", ")}`);
if (g.titulosH1 !== 1) problemas.push(`[geral] a página tem ${g.titulosH1} títulos <h1> (o certo é 1)`);
if (g.sobrouTroque) problemas.push(`[geral] sobraram ${g.sobrouTroque} marcas [TROQUE] do modelo na página`);
if (g.linksDeExemplo) problemas.push(`[geral] ${g.linksDeExemplo} botão(ões)/link(s) ainda levam pro endereço de exemplo (exemplo.com.br)`);
if (g.desenhosProvisorios.length) problemas.push(`[geral] desenhos provisórios do modelo ainda na página: ${g.desenhosProvisorios.join(", ")}`);
if (!g.marcadosInteiro) avisos.push("Nenhuma imagem marcada com data-inteiro: a checagem de corte não mediu nada. Marque o produto e os objetos animados.");
if (g.videos) avisos.push(`A página tem ${g.videos} vídeo(s). Confirme que a pessoa PEDIU vídeo e que o produto de verdade está em cena junto.`);
if (g.cenasPresas > 1) avisos.push(`A página tem ${g.cenasPresas} cenas presas. Use no máximo uma, curta, e com o produto em cena.`);
if (!g.temAvisoConceito) avisos.push("Não achei o aviso de \"site conceito, não oficial\". Se a marca não é de quem pediu, ele é obrigatório no rodapé.");

const relatorio = [
  "# Relatório de verificação — Site de Produto",
  "",
  `URL: ${url}`,
  `Data: ${new Date().toLocaleString("pt-BR")}`,
  "",
  "## Cobertura",
  ...passos.map((p) => `- ${p}`),
  `- Altura: ${desktop.alturaTelas} telas no computador, ${celular.alturaTelas} no celular`,
  "",
  "## Problemas achados automaticamente",
  problemas.length ? problemas.map((p) => `- ${p}`).join("\n") : "- nenhum",
  "",
  "## Avisos",
  avisos.length ? avisos.map((a) => `- ${a}`).join("\n") : "- nenhum",
  "",
  "## O que conferir A OLHO (abra as fotos)",
  "- sem-texto/ e sem-texto-celular/: tampando o texto, dá pra entender o que é o produto e por que ele é bom? Cada cena passa uma mensagem só com a imagem?",
  "- desktop/: o produto viaja inteiro e inclinado entre as seções, sem sumir nem pular? Pousa no lugar certo?",
  "- Cortes: nenhum produto ou objeto animado aparece cortado (nem pela borda da tela, nem por uma caixa).",
  "- Trecho parado: dois passos seguidos quase iguais = rolagem sem recompensa. Nada de cena presa em que só um vídeo muda.",
  "- Enfeite: todo objeto que se mexe diz algo de venda? O que não diz nada, sai.",
  "- Marca: nome escrito certo, nenhum selo, nota, preço ou número que não esteja nos dados reais.",
  "- celular/: composição própria, nada espremido, botão da chamada à vista.",
  "- reduzido/ e sem-js/: TODO o conteúdo aparece, legível, sem depender de animação.",
].join("\n");

await mkdir(saida, { recursive: true });
await writeFile(join(saida, "RELATORIO.md"), relatorio, "utf8");
console.log(relatorio);
console.log(`\nFotos em: ${saida}/`);
if (problemas.length) process.exitCode = 2;
