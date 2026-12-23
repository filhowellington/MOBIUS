# Entrevista, marca real e referências

## As perguntas (de uma vez, no máximo 5)

Pergunte só o que muda o site e que você não consegue descobrir sozinho.
Cada pergunta vem com opções e a sua recomendação primeiro. Linguagem
simples: nada de "hero", "parallax", "API" sem explicar.

1. **Qual é a marca e o produto, escrito certinho?** Repita o nome que você
   entendeu e peça confirmação. Nome ditado ou digitado rápido erra (uma
   letra trocada no nome da marca estraga o site inteiro, e aparece em
   todas as imagens e títulos).
2. **A marca é sua (ou do seu cliente) ou é um site conceito?** Se não for
   de quem pede, o site leva o aviso "site conceito, não oficial" no rodapé e
   o botão final leva ao site oficial ("Onde encontrar"), nunca a uma venda
   que não existe.
3. **Quais variantes de verdade entram no topo?** Sabores, cores, modelos,
   versões. Recomende 3 no topo (dá pra ver a troca sem cansar) e o resto
   nos cartões.
4. **Qual é a chamada única?** Comprar, encontrar na loja, pedir pelo
   WhatsApp, agendar. Uma só. Todos os botões levam a ela.
5. **Quanto pode gastar com imagens? Quer vídeo?** Diga a ordem de grandeza
   antes (veja "Custo" abaixo). Recomende: só imagens. Vídeo só se a pessoa
   pedir, e 1 de teste antes de qualquer outro.

Se a pessoa disser "decide você" ou não houver ninguém pra responder: escolha
a opção mais específica ao produto, anote no `BRIEF.md` e avise na entrega.
Dado que falta continua de fora: nunca invente pra preencher.

## A verdade da marca (o estoque de material)

Antes de escrever uma linha do site, junte e anote no `BRIEF.md`, com a fonte
de cada item (site oficial, embalagem, notícia de lançamento):

- nome exato da marca, do produto e de cada variante;
- linhas (ex.: tradicional, zero, proteica) e o que a embalagem diz de cada
  uma (gramas, "sem lactose", "10 g de proteína"...);
- o que é edição limitada, o que é novidade;
- onde se compra (o link oficial);
- a coisa mais específica que só esse produto tem.

**Proibido inventar:** preço que não está publicado, nota de estrelas,
depoimento, "nº 1", prêmio, número de clientes, selo. Se não achou, fica de
fora. Isso vale também pra imagem: o modelo às vezes desenha um selo ou um
texto na embalagem que não existe. Confira cada imagem e peça a remoção
(veja `imagens.md`, "Edição").

## Referências reais

Gerar tudo só a partir de texto deixa o site "com cara de IA": embalagem
parecida mas errada, lugar genérico. Antes de gerar:

1. Crie `referencias/` na pasta do site.
2. Salve ali (com nomes claros) as imagens oficiais que a pessoa enviar ou
   que estão publicadas pela própria marca: foto do produto de frente, da
   embalagem de cada variante, o logo, e, se for um lugar, fotos e mapa
   oficiais. Prefira o site da marca e as redes oficiais. Não use foto de
   banco nem de terceiros.
3. Anote em `referencias/FONTES.md` de onde veio cada uma.
4. Nos pedidos de imagem, passe essas fotos em `refs` e escreva no texto
   "use a imagem anexa como referência exata da embalagem/logo".
5. Ligue `"busca": true` no pedido do produto herói: o modelo consulta a
   busca do Google pra chegar mais perto da embalagem real. A foto de
   referência continua sendo o que mais ajuda.

Se não houver nenhuma imagem oficial disponível, avise a pessoa antes: o
resultado vai ser uma interpretação, e o rodapé deve dizer "imagens
ilustrativas".

## Custo

- Imagem: custa centavos cada, mas a conta cresce rápido (um site desses usa
  de 20 a 35 imagens, contando variantes, versões fechadas e refeitas).
- O preço muda: confira na página de preços do Google AI Studio, ponha o
  valor em `"custoPorImagem"` no arquivo de pedidos, e o script mostra a
  estimativa. Nunca chute um preço.
- Vídeo: bem mais caro que imagem, e quase sempre dispensável (o movimento
  vem da rolagem). Só com pedido da pessoa, com o preço mostrado antes, e um
  de teste primeiro.
- Combine com a pessoa o tamanho (quantas imagens) e o teto de gasto antes
  da primeira geração. Gere em lotes pequenos: o herói, confere; as
  variantes, confere; os soltos.
