#!/usr/bin/env node
/* Site de Impacto — verificador: rola a página inteira e tira screenshots
 * © 2026 Enzo Barbatto — Sparo Automações.
 *
 * Uso: node verificar.mjs --url http://localhost:4600 --saida verificacao
 * Requer: npm i playwright-core  (usa o Chrome já instalado na máquina)
 *   O pacote pode estar na pasta onde você roda o comando (ou acima dela)
 *   OU na pasta da skill — o verificador procura nos dois lugares.
 *
 * Gera:
 *   <saida>/desktop/passo-01.png ... (a página rolando em desktop)
 *   <saida>/celular/passo-01.png ... (idem, em tela de celular)
 *   <saida>/reduzido/pagina.png      (modo movimento-reduzido, página inteira)
 *   <saida>/RELATORIO.md             (erros, checagens automáticas e resumo)
 *   <saida>/checagens.json           (as mesmas checagens, para o painel)
 *
 * Sai com código 2 quando encontra problema automático.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join, dirname, resolve } from "node:path";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
function opcao(nome, padrao) {
  const i = args.indexOf("--" + nome);
  return i >= 0 && args[i + 1] ? args[i + 1] : padrao;
}

const url = opcao("url", "http://localhost:4600");
const saida = resolve(opcao("saida", "verificacao"), "exec-" + new Date().toISOString().replace(/[:.]/g, "-"));
const alvo = new URL(url);
if (!["http:", "https:"].includes(alvo.protocol) || !["127.0.0.1", "localhost", "[::1]"].includes(alvo.hostname)) {
  throw new Error("Passe uma URL da prévia local em --url.");
}

const CHROMES = [
  process.env.CHROME_PATH,
  "/usr/bin/chromium",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  process.env.LOCALAPPDATA + "/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium-browser"
];

const chrome = CHROMES.find((c) => c && existsSync(c));
if (!chrome) {
  console.error("Chrome nao encontrado. Instale o Google Chrome para verificar.");
  process.exit(1);
}

// procura o playwright-core onde o comando roda e na pasta da skill
function carregarPlaywright() {
  const bases = [process.cwd(), dirname(fileURLToPath(import.meta.url))];
  for (const base of bases) {
    try {
      return createRequire(join(base, "_.js"))("playwright-core");
    } catch {}
  }
  return null;
}

const playwright = carregarPlaywright();
if (!playwright) {
  console.error("playwright-core nao instalado. Rode, na pasta do site: npm i playwright-core");
  process.exit(1);
}
const { chromium } = playwright;

const problemas = [];
const passos = [];
const checagens = {};

// o que dá pra medir sem olhar: roda depois de rolar a página inteira
function medir() {
  const largura = window.innerWidth;
  const estouro = document.documentElement.scrollWidth - largura;
  const culpados = [];
  if (estouro > 1) {
    document.querySelectorAll("body *").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width && r.right > largura + 1 && culpados.length < 5) {
        const nome = el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") +
          (el.classList.length ? "." + [...el.classList].join(".") : "");
        culpados.push(nome);
      }
    });
  }
  const imagens = [...document.images];
  return {
    estouroLateralPx: Math.max(0, estouro),
    estouroCulpados: culpados,
    imagensQuebradas: imagens.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute("src")),
    imagensSemAlt: imagens.filter((i) => !i.hasAttribute("alt")).map((i) => i.getAttribute("src")),
    // só <a href>: <a name="..."> é âncora antiga, não link
    linksMortos: [...document.querySelectorAll("a[href]")]
      .filter((a) => { const h = (a.getAttribute("href") || "").trim(); return h === "" || h === "#"; })
      .map((a) => (a.textContent || "").trim().slice(0, 40)),
    titulosH1: document.querySelectorAll("h1").length,
    alturaTelas: +(document.documentElement.scrollHeight / window.innerHeight).toFixed(1)
  };
}

// a primeira tela, antes de rolar: o que dá pra tocar e onde começa a escolha
function medirPrimeiraTela() {
  const H = window.innerHeight;
  const visivel = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return r.width > 4 && r.height > 4 && s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.05; };
  const nome = (el) => (el.innerText || el.getAttribute("aria-label") || el.placeholder || el.value || "").trim().replace(/\s+/g, " ").slice(0, 50);
  const topo = (el) => +((el.getBoundingClientRect().top + window.scrollY) / H).toFixed(2);
  const tocaveis = [...document.querySelectorAll("a[href], button, [role=button], input, select, textarea")].filter(visivel);
  // "escolha" = onde a pessoa diz o quê, quanto ou pra quando (campo, seletor, mais/menos, opção)
  const escolhas = [...document.querySelectorAll("input, select, textarea, [role=spinbutton], [role=radio], [role=option], [aria-pressed], button")]
    .filter(visivel).filter((el) => !(el.tagName === "BUTTON" && el.type === "submit"));
  const acao = [...document.querySelectorAll('[data-acao-principal], a[href*="wa.me"], a[href*="whatsapp"], a[href^="tel:"], a[href^="mailto:"], button[type=submit]')].filter(visivel);
  return {
    elementosMarcadosFora: [...document.querySelectorAll("[data-primeira-dobra]")].filter((el) => {
      const r = el.getBoundingClientRect();
      return !visivel(el) || r.top < -1 || r.bottom > H + 1 || r.left < -1 || r.right > innerWidth + 1;
    }).map((el) => nome(el) || el.id || el.tagName),
    tocaveisNaPrimeiraTela: tocaveis.filter((el) => { const r = el.getBoundingClientRect(); return r.top < H && r.bottom > 0; }).map(nome).filter(Boolean),
    primeiraEscolhaEmTelas: escolhas.length ? Math.min(...escolhas.map(topo)) : null,
    primeiroBotaoDeAcaoEmTelas: acao.length ? Math.min(...acao.map(topo)) : null
  };
}

function registrar(nome, m) {
  checagens[nome] = m;
  if (m.estouroLateralPx > 1) {
    problemas.push(`[${nome}] a pagina vaza ${m.estouroLateralPx}px pro lado (culpados: ${m.estouroCulpados.join(", ") || "?"})`);
  }
  m.imagensQuebradas.forEach((s) => problemas.push(`[${nome}] imagem quebrada: ${s}`));
  if (nome === "celular") {
    if (m.alturaTelas > 5) problemas.push(`[celular] a pagina tem ${m.alturaTelas} telas de rolagem (o teto e 5): corte blocos`);
    const p = m.primeiraTela || {};
    if (p.elementosMarcadosFora?.length) problemas.push(`[celular] elementos marcados fora da primeira dobra ou invisíveis: ${p.elementosMarcadosFora.join(", ")}`);
    if (p.primeiraEscolhaEmTelas != null && p.primeiraEscolhaEmTelas >= 1) problemas.push(`[celular] a primeira escolha (o que, quanto, quando) so aparece na tela ${p.primeiraEscolhaEmTelas}: tem que caber na primeira tela, sem rolar`);
    if (p.primeiroBotaoDeAcaoEmTelas == null || p.primeiroBotaoDeAcaoEmTelas >= 1) problemas.push(`[celular] nao ha botao da acao principal na primeira tela`);
  }
  if (nome !== "desktop") return; // as checagens abaixo não mudam com a tela
  if (m.imagensSemAlt.length) problemas.push(`[geral] ${m.imagensSemAlt.length} imagem(ns) sem texto alternativo (alt)`);
  if (m.linksMortos.length) problemas.push(`[geral] link sem destino: ${m.linksMortos.map((t) => `"${t}"`).join(", ")}`);
  if (m.titulosH1 !== 1) problemas.push(`[geral] a pagina tem ${m.titulosH1} titulos <h1> (o certo e 1)`);
}

async function rolarETirar(navegador, nome, largura, altura, reduzirMovimento, semJs = false) {
  const contexto = await navegador.newContext({
    viewport: { width: largura, height: altura },
    reducedMotion: reduzirMovimento ? "reduce" : "no-preference",
    deviceScaleFactor: 1,
    javaScriptEnabled: !semJs
  });
  const pagina = await contexto.newPage();
  pagina.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const loc = msg.location() || {};
    if (String(loc.url || "").includes("favicon")) return; // ruido irrelevante
    problemas.push(`[${nome}] erro de console: ${msg.text()}`);
  });
  pagina.on("pageerror", (err) => problemas.push(`[${nome}] erro de pagina: ${err.message}`));

  const resposta = await pagina.goto(url, { waitUntil: "load", timeout: 30000 });
  if (!resposta?.ok()) problemas.push(`[${nome}] falha ao carregar a página: ${resposta?.status() ?? "sem resposta"}`);
  await pagina.waitForTimeout(600);
  const primeiraTela = reduzirMovimento ? null : await pagina.evaluate(medirPrimeiraTela);

  const dir = join(saida, nome);
  await mkdir(dir, { recursive: true });

  if (reduzirMovimento || semJs) {
    if (semJs) registrar(nome, await pagina.evaluate(medir));
    await pagina.screenshot({ path: join(dir, "pagina.png"), fullPage: true });
    passos.push(`${nome}: pagina inteira (1 imagem)`);
    await contexto.close();
    return;
  }

  const alturaTotal = await pagina.evaluate(() => document.documentElement.scrollHeight);
  const passo = Math.round(altura * 0.75);
  const total = Math.max(1, Math.ceil((alturaTotal - altura) / passo) + 1);

  for (let i = 0; i < total; i++) {
    await pagina.evaluate((y) => window.scrollTo(0, y), i * passo);
    await pagina.waitForTimeout(700); // deixa as animacoes assentarem
    const num = String(i + 1).padStart(2, "0");
    await pagina.screenshot({ path: join(dir, `passo-${num}.png`) });
  }
  passos.push(`${nome}: ${total} passos de rolagem (${largura}x${altura})`);
  registrar(nome, { ...(await pagina.evaluate(medir)), primeiraTela });
  await contexto.close();
}

console.log(`Verificando ${url} ...`);
const navegador = await chromium.launch({ executablePath: chrome, headless: true });

try {
  await rolarETirar(navegador, "desktop", 1440, 900, false);
  await rolarETirar(navegador, "celular", 390, 844, false);
  await rolarETirar(navegador, "reduzido", 390, 844, true);
  await rolarETirar(navegador, "sem-js", 390, 844, true, true);
} finally {
  await navegador.close();
}

const relatorio = [
  "# Relatorio de verificacao — Site de Impacto",
  "",
  `URL: ${url}`,
  `Data: ${new Date().toLocaleString("pt-BR")}`,
  "",
  "## Cobertura",
  ...passos.map((p) => `- ${p}`),
  "",
  "## Primeira tela e tamanho (celular, 390x844)",
  `- Telas de rolagem: ${checagens.celular?.alturaTelas} (teto: 5)`,
  `- Primeira escolha (o que, quanto, quando) aparece na altura: ${checagens.celular?.primeiraTela?.primeiraEscolhaEmTelas ?? "nenhuma escolha encontrada"} (tem que ser menor que 1)`,
  `- Primeiro botao da acao aparece na altura: ${checagens.celular?.primeiraTela?.primeiroBotaoDeAcaoEmTelas ?? "nenhum"} (tem que ser menor que 1)`,
  `- Da pra tocar na primeira tela: ${(checagens.celular?.primeiraTela?.tocaveisNaPrimeiraTela || []).map((t) => `"${t}"`).join(", ") || "nada"}`,
  "",
  "## Problemas detectados automaticamente",
  problemas.length ? problemas.map((p) => `- ${p}`).join("\n") : "- nenhum",
  "",
  "## O que conferir A OLHO nos screenshots",
  "- Primeira tela (celular/passo-01.png): um estranho entende o que e o negocio, o que da pra fazer, e faz, sem rolar?",
  "- Trecho morto: dois passos seguidos praticamente iguais = rolagem sem recompensa",
  "- Contraste: todo texto legivel sobre o fundo daquele momento",
  "- Cortes: nada importante cortado na borda, no desktop e no celular",
  "- Ritmo: o pico aparece com espaco de sobra, nao espremido",
  "- Reduzido: TODO o conteudo visivel e legivel sem nenhuma animacao"
].join("\n");

await mkdir(saida, { recursive: true });
await writeFile(join(saida, "RELATORIO.md"), relatorio, "utf8");
await writeFile(join(saida, "checagens.json"),
  JSON.stringify({ url, data: new Date().toISOString(), problemas, checagens }, null, 2), "utf8");

console.log(relatorio);
console.log(`\nScreenshots em: ${saida}/`);
if (problemas.length) process.exitCode = 2;
