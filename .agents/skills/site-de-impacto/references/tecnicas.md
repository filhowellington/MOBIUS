# Técnicas da Site de Impacto

Adapte os exemplos ao negócio e à página; nenhum é obrigatório. Originais de Enzo Barbatto — Sparo Automações.

## Antes de animar: escolha uma ideia que vende

| Negócio | Genérico (proibido) | Específico (o caminho) |
|---|---|---|
| Floricultura com entrega no mesmo dia | galeria de buquês, "flores para todos os momentos" | a primeira tela é **um buquê que a pessoa monta**: cada toque acrescenta uma flor do catálogo real, com o nome e o preço dela, e o total sobe junto; o buquê pronto é o botão de pedir |
| Barbearia | galeria de cortes | a cadeira gira e mostra o serviço e o preço; embaixo dela, os horários livres de hoje; tocar num horário já é agendar |
| Contador | ícones de gráfico | o próximo prazo do cliente contando em dias, com um botão só: "quero entregar antes disso" |
| Oficina | foto de carro | o painel do carro com as luzes de aviso; a pessoa toca na luz que acendeu no dela e pede o orçamento daquilo |

Os casos acima são ilustrações de raciocínio, não dados para publicar. Só use horários, preços e promessas confirmados; pedir pelo WhatsApp não equivale a agendar.

**Direção de arte:** dê nome ao mundo visual, defina 4–6 cores com um acento dominante e use textura com parcimônia. Faça a tipografia participar da composição; title e arte não devem roubar espaço dos controles no celular. Experimente uma fonte de título com personalidade (Fraunces, Bricolage Grotesque, Instrument Serif ou Syne) e uma fonte de leitura. Evite recorrer por padrão a creme e terracota com serifa, gradiente roxo–azul, cards repetidos com sombra ou centralização em série; a marca pode justificar uma escolha específica.

### 1. Esqueleto

```html
<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Nome do negócio · a tese em poucas palavras</title>
<meta name="description" content="Uma frase específica, com o fato mais forte.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght,SOFT,WONK@9..144,300..900,0..100,0..1&family=Inter+Tight:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="estilo.css">
<script>document.documentElement.classList.add("js");</script>
</head>
<body>
  ...
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js" defer></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js" defer></script>
  <script src="app.js" defer></script>
</body>
</html>
```

### 2. Arranque seguro do JS (sempre o primeiro bloco do app.js)

```js
const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
const temGsap = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
if (temGsap) gsap.registerPlugin(ScrollTrigger);
const animar = temGsap && !calmo;   // sem GSAP ou com movimento reduzido: página parada e completa
```

### 3. Revelar ao entrar (nasce visível, anima por cima)

```js
if (animar) {
  gsap.utils.toArray("[data-revela]").forEach((el) => {
    gsap.from(el, {
      y: 60, opacity: 0, duration: 1, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 85%", once: true }
    });
  });
}
```
`gsap.from` parte do estado final que já está no CSS: se o JS falhar, tudo
aparece. Nunca coloque `opacity:0` no CSS.

### 4. Título que se monta (letra a letra ou palavra a palavra)

```js
function quebrar(el, por = "letra") {
  const texto = el.textContent;
  el.setAttribute("aria-label", texto);
  const partes = por === "letra" ? [...texto] : texto.split(/(\s+)/);
  el.replaceChildren(...partes.map((p) => {
    if (/^\s+$/.test(p)) return document.createTextNode(p);
    const span = document.createElement("span");
    span.className = "pedaco";
    span.setAttribute("aria-hidden", "true");
    span.style.display = "inline-block";
    span.textContent = p;
    return span;
  }));
  return el.querySelectorAll(".pedaco");
}
const linha = document.querySelector("h1 .linha-1");
if (animar && linha) {
  const pedacos = quebrar(linha);
  gsap.from(pedacos, { yPercent: 110, rotate: 8, opacity: 0, stagger: 0.03, duration: 0.9, ease: "back.out(1.6)" });
}
```
CSS: `.linha-1 { display:block; overflow:hidden; }` pra as letras subirem "de dentro".

### 5. Efeito curto acionado pela escolha

Anime a ilustração ou o estado visual da escolha, sem `pin`. Aplique o estado final imediatamente quando o movimento estiver reduzido.

### 6. Catálogo compacto

Prefira uma lista vertical ou um trilho nativo (`overflow-x: auto` no próprio trilho). Não use captura de rolagem vertical nem esconda escolhas obrigatórias fora da primeira tela.

### 7. Número que conta

```js
document.querySelectorAll("[data-conta]").forEach((el) => {
  const fim = Number(el.dataset.conta);
  if (!animar) { el.textContent = fim; return; }
  const obj = { v: 0 };
  gsap.to(obj, { v: fim, duration: 2, ease: "power2.out",
    scrollTrigger: { trigger: el, start: "top 80%", once: true },
    onUpdate: () => (el.textContent = Math.round(obj.v)) });
});
```
HTML: `<span data-conta="15">15</span>` (o número real já está escrito).

### 8. Fundo que muda de cor por seção

```js
if (animar) {
  document.querySelectorAll("[data-cor]").forEach((sec) => {
    ScrollTrigger.create({
      trigger: sec, start: "top 50%", end: "bottom 50%",
      onToggle: (s) => s.isActive && gsap.to("body", { backgroundColor: sec.dataset.cor, color: sec.dataset.tinta || "", duration: 0.6 })
    });
  });
}
```

### 9. Partículas em canvas (poeira, faísca, fumaça, neve)

```js
function particulas(canvas, { cor = "255,240,220", qtd = 60, sobe = true } = {}) {
  if (calmo || !canvas || !("IntersectionObserver" in window)) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  let W, H, vivo = false;
  const ps = [];
  function medir() { W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function nova() { return { x: Math.random() * W, y: H + Math.random() * H * 0.3, r: 8 + Math.random() * 26, v: 0.3 + Math.random() * 0.8, a: 0, o: Math.random() * Math.PI * 2 }; }
  medir(); for (let i = 0; i < qtd; i++) { const p = nova(); p.y = Math.random() * H; ps.push(p); }
  addEventListener("resize", medir);
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !vivo) requestAnimationFrame(passo);
    vivo = e.isIntersecting;
  }).observe(canvas);
  function passo(t) {
    if (!vivo) return;
    ctx.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.y -= p.v * (sobe ? 1 : -1); p.x += Math.sin(t / 900 + p.o) * 0.4; p.a = Math.min(1, p.a + 0.01);
      const vida = Math.max(0, 1 - Math.abs(p.y / Math.max(H, 1) - 0.5) * 2);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, `rgba(${cor},${0.18 * vida * p.a})`); g.addColorStop(1, `rgba(${cor},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      if (p.y < -p.r || p.y > H + p.r * 2) Object.assign(p, nova());
    }
    requestAnimationFrame(passo);
  }
}
particulas(document.querySelector("#particulas"));
```
O canvas fica `position:absolute; inset:0; pointer-events:none` atrás do texto.

### 10. Desenho que se traça (SVG)

```js
if (animar) {
  document.querySelectorAll("[data-traca] path").forEach((p) => {
    const L = p.getTotalLength();
    gsap.fromTo(p, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, ease: "none",
      scrollTrigger: { trigger: p.closest("svg"), start: "top 80%", end: "bottom 40%", scrub: true } });
  });
}
```

### 11. Relógio vivo

Consulte `Intl.DateTimeFormat().formatToParts()` usando o fuso confirmado do negócio. Calcule apenas estados sustentados pelos dados: dias da semana, hora local e exceções publicadas. Sem essa cobertura, não diga “aberto agora” ou “amanhã”. Preserve no HTML os horários oficiais como fallback.

### 12. Botão fixo no celular

```css
.fixo {
  position: fixed; left: 12px; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom, 0px));
  z-index: 50; display: none;
}
@media (max-width: 760px) { .fixo { display: flex; } body { padding-bottom: 84px; } }
```
```html
<a class="fixo botao" href="https://wa.me/55DDDNUMERO?text=Oi!%20Quero%20agendar%20um%20hor%C3%A1rio">Agendar no WhatsApp</a>
```
(Use o número que está no site original. O texto do botão e a mensagem são a
**ação principal** do objetivo, com as palavras do cliente.)

### 13. Grão (matéria no fundo)

```css
body::after {
  content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 100; opacity: .07; mix-blend-mode: overlay;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
```

### 14. Faixa corrida (marquee) sem JS

```css
.faixa { overflow: hidden; white-space: nowrap; }
.faixa > div { display: inline-flex; gap: 3rem; animation: corre 28s linear infinite; }
@keyframes corre { to { transform: translateX(-50%); } }
@media (prefers-reduced-motion: reduce) { .faixa > div { animation: none; } }
```
Duplique o conteúdo dentro da `div` pra a volta não ter buraco.

### 15. Ilustração em SVG com cara de feito à mão

- Formas orgânicas: `path` com curvas (`C`/`Q`), nunca só retângulos.
- Profundidade com 2–3 tons da mesma cor + um brilho (`radialGradient`).
- Objeto alongado (ferramenta, garrafa, pincel): corpo com `linearGradient`
  do claro ao escuro + 2–4 detalhes em diagonal num tom mais claro.
- Fachada ou vitrine: arco (`A`) ou toldo em `path` ondulado, textura em
  `pattern`, luz de dentro com `radialGradient`, e o canvas de partículas
  por cima.
- Use `filter: drop-shadow(...)` no CSS pra a peça descolar do fundo.

### 16. A ação na primeira tela (o momento-assinatura)

A primeira tela do celular (390 × 844) fecha a ação inteira: frase clara,
escolhas e botão. Reserve a altura antes de desenhar:

```css
.topo { min-height: 100svh; display: grid; grid-template-rows: auto auto 1fr auto; }
/* cabeçalho · título (até ~30% da tela) · objeto com as escolhas · botão */
.topo h1 { font-size: clamp(2.6rem, 11vw, 11rem); line-height: .9; }
.escolhas { align-self: end; }
.concluir { position: sticky; bottom: max(12px, env(safe-area-inset-bottom)); }
```

Escolha por toque (mais/menos) que muda o desenho e a mensagem na hora:

```js
const estado = { item: "", quantidade: 1, nome: "" };   // comece pelo pedido mais comum do negócio
function montarMensagem() {
  const linhas = ["Oi! Quero " + estado.quantidade + " " + estado.item + "."];
  if (estado.nome.trim()) linhas.push("Nome: " + estado.nome.trim());   // campo vazio não entra
  return linhas.join("\n");
}
function atualizar() {
  botao.href = "https://wa.me/" + NUMERO + "?text=" + encodeURIComponent(montarMensagem());
  desenho.style.setProperty("--quantidade", estado.quantidade);         // o objeto reage ao toque
}
```

Use um link inicial real que não assuma escolhas obrigatórias: na versão sem JS, peça os dados na conversa ou use um formulário funcional. A função acima é só a montagem; conecte os controles ao estado e valide as escolhas obrigatórias antes de abrir a conversa.
