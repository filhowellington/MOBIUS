# Técnicas

Tudo que está no `modelo/` já funciona. Aqui está o porquê de cada peça e
como fazer as versões mais fortes.

Sumário: 1. Completo em repouso · 2. Troca de variante · 3. O produto que
viaja · 4. Pico: o produto se multiplica e pousa nos cartões · 5. Cartões ·
6. Monte o seu · 7. Cena presa curta · 8. Nada cortado · 9. Celular

## 1. Completo em repouso

- O `<head>` põe a classe `js` no `<html>` antes de tudo. Os estados
  escondidos de animação só existem sob `.js` (ex.: `.js [data-revela] {
  opacity: 0 }`). Sem JavaScript, nada fica escondido.
- Com "reduzir movimento", o `app.js` marca tudo como já visto e não liga a
  viagem nem a cena presa; o CSS desliga as transições.
- A variante 1 vem marcada com a classe `ativo` no HTML: sem JavaScript, o
  topo mostra ela inteira.

## 2. Troca de variante (o mundo muda de cor)

- Cada peça de uma variante tem `data-v="N"`: o produto que viaja, as
  imagens das paradas, o grupo de flutuantes, o bloco de texto. Trocar =
  pôr `ativo` em todos com aquele `data-v` e tirar dos outros.
- A cor vem do botão: `data-cor` e `data-cor-luz`. O script grava em
  `--mundo` e `--mundo-luz` no `<html>`, e tudo que usa essas variáveis
  (fundo do topo, brilho, títulos, fecho) muda junto, com transição.
- O produto que sai ganha `saindo` (vai pra um lado, inclinado) e o que
  entra vem do outro. Os flutuantes entram com mola e um pequeno atraso
  entre eles.
- Troca sozinha a cada ~4 s só enquanto a pessoa está no topo; para de vez
  quando ela toca num botão.

## 3. O produto que viaja

O produto do topo desce inclinado e pousa na seção seguinte.

- **Paradas:** a `.vaga` do topo e cada elemento `[data-parada]`, na ordem
  da página. Toda parada tem a mesma proporção da tela padrão dos produtos
  (`aspect-ratio: 1000 / 1320`), então a altura dela não muda quando a imagem
  termina de carregar.
- **Medir no documento, não na tela.** A posição de cada parada é somada com
  `offsetTop`/`offsetLeft` subindo pelos `offsetParent`. Esses números não
  incluem transformações, então não mudam enquanto o produto se mexe.
  (`getBoundingClientRect` inclui, e a medida sai torta.) Mede de novo em
  `resize`, `load`, quando as fontes chegam e quando cada imagem carrega.
- **Quando:** a parada N está "no ponto" quando a rolagem a deixa no centro
  da tela: `rolagem = (fundo - altura/2) - alturaDaTela/2`. Entre duas
  paradas, o progresso `t` vai de 0 a 1.
- **Como:** posição horizontal e largura com curva suave, posição vertical
  linear, inclinação `sin(t·π) × -15°` (inclina no meio do caminho, chega
  reto). Tudo num único `transform` no `.viajante`, com origem na base.
- **Passagem de bastão:** enquanto viaja, as imagens das paradas ficam
  invisíveis (`.viagem .parada:not(.chegou) .produto { visibility: hidden }`).
  Ao chegar na última, o viajante some e a parada ganha `chegou`: a imagem
  dela, no mesmo lugar e da mesma variante, assume. A partir dali o produto é
  da seção (pode ganhar efeitos próprios, entrar num cartão etc.).
- **Mais de uma parada:** funciona (testado com duas). Ao passar por uma
  parada do meio, o produto segue viagem e a imagem daquela parada continua
  escondida: a seção fica sem o produto. Só ponha uma parada no meio se a
  seção fizer sentido sem ele depois, e confira nas fotos que a viagem não
  cobre texto importante (o produto passa por cima de tudo).
- **Camadas:** o topo tem `position: relative; z-index: 3`, acima das seções
  seguintes, e a `.vaga` fica FORA do `.topo-fundo` (que tem `overflow:
  hidden`). Se o viajante ficar dentro de uma caixa que corta, ele aparece
  cortado no caminho.

## 4. Pico: o produto se multiplica e pousa nos cartões

A versão mais forte (e a mais elogiada) da transição: o produto vem do topo,
para na apresentação, **fica parado na tela enquanto a página passa**, e as
outras variantes saem de trás dele, fechadas, voam cada uma pro seu cartão e
**abrem a tampa ao pousar**, soltando o ingrediente daquela variante.

Ingredientes:
- Cada cartão tem um `.cartao-produto` com 4 imagens empilhadas: `aberto`,
  `fechado` (edição do aberto: mesmo pixel), `tampa` (recorte solto) e
  `solto` (o ingrediente).
- O fundo do cartão sobe junto com a chegada: uma variável `--chegou` (0 a 1)
  controla a opacidade e a posição do `::before` que pinta o cartão.

Roteiro, com `u` = progresso do trecho entre a apresentação e os cartões:
- `u` de 0 a 0,5: o líder (produto da variante ativa) fica parado na tela
  (a posição no documento acompanha a rolagem) e encolhe um pouco.
- `u` de 0,5 a 1: o líder desliza até o cartão dele; o bastão passa para o
  `.cartao-produto` do líder.
- Os outros, um de cada vez (`sai = 0,5 + 0,03·k`, `chega = 0,84 + 0,028·k`),
  saem da posição do líder, fechados, e voam com um leve giro até o seu
  cartão. Perto de chegar: troca de fechado pra aberto, a tampa salta
  (`translate(60%, -150%) rotate(85°)` e some) e o solto cresce com mola.

Peça central (generalize os nomes):

```js
const mola = (t) => { const x = t - 1; return 1 + 2.70158 * x * x * x + 1.70158 * x * x; };
// p = peça do cartão; px, py, pw = posição (centro, base) e largura no documento; pg = giro
// chegou = 0..1 (fundo do cartão sobe); v = 0..1 (abertura da tampa)
function voarFechado(p, px, py, pw, pg, chegou, v) {
  const t = p.alvo; // posição de repouso da peça, medida no documento
  p.el.style.opacity = "1";
  p.el.style.transform = `translate(${px - t.cx}px, ${py - t.by}px) rotate(${pg}deg) scale(${pw / t.w})`;
  p.cartao.style.setProperty("--chegou", chegou.toFixed(3));
  const troca = faixa(v, 0, 0.3);
  p.fechado.style.opacity = String(1 - troca);
  p.aberto.style.opacity = String(troca);
  p.tampa.style.opacity = v <= 0 || v >= 1 ? "0" : String(Math.min(1, (1 - v) / 0.3));
  p.tampa.style.transform = `translate(${v * 60}%, ${v * -150}%) rotate(${v * 85}deg)`;
  p.solto.style.transform = `scale(${mola(faixa(v, 0.25, 1))})`;
}
```

Cuidados:
- Fileiras de baixo (quando os cartões quebram linha) e celular: em vez de
  voar do líder, cada produto **cai de cima** direto no seu cartão quando o
  cartão entra na tela, com queda curta pra não passar por cima da fileira
  de cima.
- Um filtro que esconde cartões muda as posições: chame a medição de novo.
- Estados: "antes" (cartão vazio e invisível), "voando", "pousado" (tudo
  limpo, hover liberado). Só escreva estilos quando o estado muda, pra não
  pesar.
- Precisa das versões fechadas e da tampa: são mais 1 + N imagens. Combine
  isso no custo.

Outras opções de pico pra oferecer (lei 5): os produtos caem de cima, um por
cartão, com pulinho; o produto gira e troca de variante a cada volta até
parar no cartão; pra lugar, um veículo do lugar atravessa a tela num trilho
levando de uma área à outra.

## 5. Cartões

- O produto sai por cima com margem negativa (`margin-top` negativo no
  `.cartao-produto` e `margin-top` positivo no cartão pra abrir espaço).
- Quando o cartão entra na tela, ganha `chegou`: o produto sobe com mola,
  em cascata (atraso pela posição na fileira). Sem JavaScript, já vem no
  lugar.
- O `+` guarda o item na "seleção" (contador no menu, lista no fecho, botão
  de copiar). É o jeito de a pessoa montar o pedido na cabeça sem um
  carrinho de mentira.

## 6. Monte o seu

- Botões com o recorte do item. Ao tocar, nasce uma cópia do recorte em
  cima da "zona" do produto (a boca do pote, a tela do aparelho, a pele),
  vindo de cima, girada e pequena, e pousa com mola; o produto dá uma
  tremidinha.
- Ajuste a `.monte-zona` (posição e tamanho em %) à abertura do seu produto.
- O produto do "monte o seu" acompanha a variante escolhida no topo (as
  imagens têm `data-v`) e o resumo usa o nome dela. Tudo na página que tiver
  `data-v` segue a troca: mantenha assim, pra cor do mundo e produto nunca
  ficarem desencontrados.
- O resumo em texto ("O seu: X + Y") vai pra seleção com um botão.
- Precisa dizer algo de venda: "combina com o que você gosta", "vem com
  esses acessórios", "a rotina em 3 passos". Se não disser nada sobre esse
  produto, troque por outra interação (com sugestões, lei 5).

## 7. Cena presa curta

- `<section data-presa data-telas="2.6" data-etapas="4">` com um `.palco`
  dentro (`position: sticky`). O script publica `--progresso` (0 a 1) e
  acende um item da lista por etapa.
- O produto continua em cena, reagindo ao `--progresso` (gira e cresce de
  leve). No máximo uma cena presa por site, de 2 a 3 telas.

## 8. Nada cortado

- Marque com `data-inteiro` o produto e todo objeto animado. O verificador
  acusa quando um deles é cortado por uma caixa com `overflow` escondido ou
  pela lateral da tela.
- Elementos que viajam ou animam ficam fora de caixas com `overflow:
  hidden`. Se precisar cortar o fundo de uma seção, corte o fundo (uma
  camada só de decoração), não a seção inteira.
- Flutuantes decorativos podem sangrar pela borda (é intencional), mas o
  produto nunca.

## 9. Celular

- `matchMedia("(min-width: 761px)")` liga a viagem; abaixo disso ela
  desliga e cada parada mostra a própria imagem.
- Topo: palavra no alto, produto logo abaixo, texto e botão embaixo dele,
  trocador na base. Use `svh` nas alturas pra barra do navegador não empurrar
  nada.
- Cartões em 2 colunas, com espaço em cima pro produto sair.
