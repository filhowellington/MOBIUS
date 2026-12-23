# Verificação: ver o site de verdade antes de entregar

## Rodar

```
npm i sharp playwright-core                       (uma vez, na pasta do site; precisa do Google Chrome instalado)
node <skill>/scripts/servir.mjs --pasta <pasta-do-site> --porta 4600         (deixe rodando em segundo plano)
node <skill>/scripts/verificar.mjs --url http://localhost:4600 --saida <pasta-do-site>/verificacao
```

Se a porta estiver ocupada, use outra (4601, 4602...).

## O que o verificador faz sozinho

Rola a página a cada meia tela no computador (1440 x 900) e no celular
(390 x 844), tira uma foto por passo, e repete a rolagem com todo texto
apagado (`sem-texto/`). Tira uma foto da página inteira com "reduzir
movimento" (`reduzido/`) e outra sem JavaScript (`sem-js/`). No
`RELATORIO.md` acusa:

- produto ou objeto marcado `data-inteiro` cortado (por uma caixa ou pela
  lateral da tela), com o passo em que aconteceu;
- página vazando pro lado, imagem quebrada, imagem sem `alt`, link sem
  destino, número de `<h1>` diferente de 1;
- marcas `[TROQUE]` esquecidas;
- vídeo na página, mais de uma cena presa, aviso de site conceito faltando.

## O que só você vê (abra as fotos, uma por uma)

- [ ] **Sem ler** (`sem-texto/` e `sem-texto-celular/`): em cada cena, dá pra
      dizer o que é o produto e por que ele é bom? Compare com a frase do
      teste "sem ler" que está no `BRIEF.md`. Não confirmou? Troque a imagem
      da cena, não o texto.
- [ ] **A viagem** (`desktop/`, primeiros passos): o produto desce inteiro,
      inclinado no meio do caminho, e pousa no lugar certo, sem piscar nem
      pular na passagem de bastão? Some algum pedaço no caminho?
- [ ] **A troca de variante**: na foto do topo, produto, flutuantes, texto e
      cor de fundo são todos da mesma variante?
- [ ] **Trecho parado**: dois passos seguidos quase iguais = rolagem sem
      recompensa. Encurte ou dê movimento ao produto ali.
- [ ] **Enfeite**: algum objeto se mexe sem dizer nada de venda? Tire.
- [ ] **Marca e dados**: o nome está escrito certo em todo lugar (inclusive
      nas imagens)? Algum selo, nota, preço ou número que não está na lista
      de dados reais do `BRIEF.md`? Tire (e refaça a imagem, se for nela).
- [ ] **Contraste**: todo texto legível em cima do fundo daquele momento,
      inclusive nas variantes de cor mais clara.
- [ ] **Celular** (`celular/`): composição própria, produto inteiro, botão
      da chamada à vista, nada espremido nem sobreposto.
- [ ] **Repouso** (`reduzido/` e `sem-js/`): todo o conteúdo aparece e é
      legível, inclusive as 3 variantes nos cartões e a lista acesa.

## Duas voltas

Conserte tudo, rode de novo e olhe as fotos de novo. Só entregue depois de
uma volta limpa. Se não houver navegador pra rodar o verificador, diga isso
claramente na entrega: o site não foi visto rolando.
