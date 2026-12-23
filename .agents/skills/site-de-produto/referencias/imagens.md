# Imagens no Nano Banana 3

## Preparar (uma vez)

1. A chave: em aistudio.google.com → "Get API key". Crie um arquivo `.env`
   na pasta do projeto com a linha `AI_STUDIO_API_KEY=sua-chave` (o script
   também aceita `GEMINI_API_KEY`, ou a chave numa variável de ambiente).
   Nunca escreva a chave no chat, no código do site ou no arquivo de pedidos.
   Confira que `.env` está no `.gitignore` se o projeto usa git.
2. Node 20 ou mais novo (a versão LTS atual). Na pasta do site: `npm i sharp playwright-core`
   (sharp trata as imagens; playwright-core tira as fotos da verificação
   usando o Chrome que já está instalado).

## A chamada (como funcionou)

O script `<skill>/scripts/gerar-imagens.mjs` já faz isto; está aqui pra você
entender e conferir se algo mudar:

- `POST https://generativelanguage.googleapis.com/v1beta/interactions`
- cabeçalhos: `x-goog-api-key: <chave>`, `Content-Type: application/json`,
  `Api-Revision: 2026-05-20`
- corpo: `model: "gemini-nano-banana-3"`, `input` com as imagens de
  referência (`{type: "image", mime_type, data: <base64>}`) e depois o texto
  (`{type: "text", text}`), `response_format: {type: "image", background:
  "transparent", mime_type: "image/png", aspect_ratio, image_size}`,
  `generation_config: {thinking_level}` e, se quiser a busca do Google,
  `tools: [{type: "google_search", search_types: ["web_search", "image_search"]}]`.
- a resposta pode trazer mais de uma imagem (rascunhos do "pensar"): a
  última é a final.

Esta é uma área que muda rápido. **Se a chamada falhar com erro de formato,
de modelo ou de endereço (400, 404), não insista mudando coisas no escuro:**
abra a documentação oficial (ai.google.dev/gemini-api/docs), confira o nome
do modelo, o endereço e a revisão atuais, ajuste o script e só então tente
de novo, com UM pedido. O script já para a fila sozinho nesses erros.

## O arquivo de pedidos

Modelo em `<skill>/modelo/pedidos-exemplo.json`. Cada pedido: `nome`,
`prompt`, `proporcao` ("3:4" pro produto em pé, "1:1" pros soltos, "16:9"
pra cenas), `tamanho` ("2K" pro produto, "1K" pros soltos), `fundo`
("transparent" pra recortes, "opaque" pra cena com fundo), `refs`, `busca`,
`pensar` ("high" pro herói e variantes, "minimal" pros soltos simples).

```
node <skill>/scripts/gerar-imagens.mjs pedidos.json                 # só simula: lista e conta
node <skill>/scripts/gerar-imagens.mjs pedidos.json --gerar produto-a   # gera só o herói
node <skill>/scripts/gerar-imagens.mjs pedidos.json --gerar         # gera o que falta
```

Sem nomes, gera só o que ainda não existe na pasta de saída. Com nomes,
refaz esses (sobrescreve).

## A ordem que funciona

1. **O herói primeiro, sozinho.** Uma variante, aberta/pronta pra consumir,
   com as fotos reais em `refs` e `busca: true`. Confira: embalagem fiel,
   logo certo, nenhum selo ou texto inventado, nada cortado na borda.
2. **Limpeza, se precisar.** Se o herói veio com algo inventado (um selo,
   uma nota), peça uma edição usando ele mesmo como referência: "remova só o
   selo X e preencha com o mesmo desenho em volta; mantenha todo o resto
   idêntico". Salve com outro nome (ex.: `produto-a-limpo`) e use o
   `renomear` do tratamento.
3. **As outras variantes como edição do herói.** Passe o herói em `refs` e
   diga "use a imagem anexa como referência exata do formato, do logo, do
   ângulo, da luz, da escala e do enquadramento; crie a mesma embalagem na
   variante X". Assim todas ficam no mesmo ângulo e tamanho.
4. **Versões do mesmo produto (fechado/aberto, ligado/desligado) como
   edição de cada variante.** "Edite a imagem anexa: feche a embalagem...
   mantenha corpo, rótulo, tamanho, posição, ângulo e luz idênticos." A
   edição mantém o produto no mesmo pixel: no site, um troca pelo outro sem
   pular.
5. **Os soltos** (ingredientes, peças, tampa, respingo): baratos, em lote,
   `1K`, `pensar: minimal`, cada um sozinho no quadro.

## Frases que ajudam no prompt (em inglês rende melhor)

- Recorte limpo: "Isolated on a transparent background, crisp silhouette
  edges, zero outline, zero outer glow, zero drop shadow, no surface, no
  reflection."
- Comida que dá fome: "Appetizing premium advertising food photography,
  ultra sharp, photorealistic, soft bright light from the upper left."
- Soltos que combinam entre si: repita a mesma luz em todos ("soft bright
  light from the upper left") e "floating in the air".
- Contra invenção: "Do not include any award seal, rating, badge or text
  that is not on the real packaging."
- Lugar ou série de objetos no mesmo estilo: gere o primeiro e passe como
  referência dos outros com "use the attached image only as a reference for
  style, scale, camera angle and lighting".
- Nada cortado: "the whole object fully visible with clean margins on all
  sides".

## Conferir cada imagem gerada

Abra uma por uma (não só a folha de contato) e procure: texto ou selo que
não existe no produto real, nome da marca com letra trocada, parte cortada
pela borda do quadro, mão ou superfície que não foi pedida, sombra presa no
recorte. Achou? Refaça só aquela, com o problema dito no prompt.

## Tratamento

```
node <skill>/scripts/tratar-imagens.mjs <pasta-do-site> --config tratar.json
```

Lê `<pasta>/assets`, escreve `<pasta>/img` (WebP) e `<pasta>/_conferir`
(folhas de contato). Modelo de configuração em
`<skill>/modelo/tratar-exemplo.json`. O que ele resolve:

- **A névoa no recorte.** O modelo deixa pixels quase invisíveis perto das
  bordas. Se o produto for medido contando esses pixels, cada variante sai
  com um tamanho diferente. Por isso o produto é medido com corte alto de
  transparência (`corteProduto: 128`); os soltos usam corte baixo (`corte:
  12`) pra não comer bordas macias como mel, fumaça ou cabelo. O script
  avisa quando acha névoa.
- **Todos os produtos na mesma tela.** Mesma largura, mesma base, mesmo
  tamanho de arquivo (padrão 1000 x 1320). No site, todas as vagas do
  produto usam essa proporção, e trocar de variante ou de versão não pula.
  Use `"medida": "altura"` se as embalagens forem de formatos diferentes
  (garrafa e lata, por exemplo).
- **Mesmo recorte pra um par** (`mesmoRecorte`): quando uma imagem é a
  edição de outra (cheia/vazia), use a caixa da original pras duas.
- **WebP leve**: produto ~100 KB, soltos ~50 a 120 KB.

Depois, **abra as folhas de contato** e confira: produtos alinhados na base,
mesmo tamanho, nada cortado, nenhum texto inventado. Só então monte o site.

## Vídeo

Só se a pessoa pedir. Mostre o preço antes, gere 1 de teste curto e em
resolução baixa, e mostre antes de qualquer outro. No site, vídeo nunca
substitui o produto em cena e nunca fica preso na tela por várias rolagens.
O caminho certo pro movimento é a rolagem animando os recortes.
Quando a pessoa pedir um efeito com vídeo (algo caindo no produto, o produto
girando), siga `efeitos-com-video.md`: o vídeo vira quadros alinhados à
foto, nunca um vídeo solto por cima dela.
