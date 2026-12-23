---
name: site-de-produto
description: Crie ou adapte landing pages e vitrines visuais centradas em um produto físico, embalagem ou coleção de variantes. Use para apresentar o produto com imagens fiéis, troca de cor ou sabor, transições entre seções, cartões de produto ou configuradores. Também serve a apresentações de lugares com uma jornada visual equivalente.
---

# Site de Produto

## Defina a história de compra

1. Use o que o usuário já informou sobre marca, público e objetivo. Consulte [Entrevista e referências reais](referencias/entrevista.md) para resolver as lacunas que alteram o site. Confirme variantes, características, preço e destino da ação quando forem necessários. Se a marca for de terceiros e o projeto for conceitual, identifique-o no rodapé e mantenha as ações coerentes com esse caráter.
2. Planeje as cenas com [a referência de jornada](referencias/jornada.md). Em cada uma, defina o que a imagem comunica antes da leitura e o que o visitante pode fazer. Proponha opções se houver uma escolha de direção que mude materialmente a vitrine. Faça o pico acontecer na passagem entre duas seções, dando ao movimento do produto uma função, como revelar ingredientes, comparar versões ou mostrar uma peça aberta.

## Prepare os elementos visuais

- Aproveite fotos e recortes aprovados. Para variantes que trocam no mesmo quadro, mantenha escala, ponto de apoio e enquadramento consistentes. Revise rótulo, grafia, acabamento, cor e selos antes de usar imagens geradas.
- Quando a geração for necessária, use a ferramenta autorizada para a tarefa. O [guia de imagens](referencias/imagens.md) descreve a alternativa com AI Studio. Use [o pedido de exemplo](modelo/pedidos-exemplo.json) como esquema e [gerar-imagens.mjs](scripts/gerar-imagens.mjs) sem `--gerar` para simular. Confira o preço atual e obtenha autorização válida antes de executar uma chamada paga. Use referências autorizadas e mantenha a chave fora do código, da saída e da pasta pública. Valide primeiro uma imagem principal e derive as variantes dela.
- Use [tratar-imagens.mjs](scripts/tratar-imagens.mjs) com Node 20+ e `sharp` quando precisar padronizar transparências e converter para WebP. Confira a folha de contato e use [o exemplo de configuração](modelo/tratar-exemplo.json) para ajustar medidas e enquadramento.
- Use [a referência de vídeo](referencias/efeitos-com-video.md) somente quando o efeito de vídeo fizer parte do pedido. Valide uma amostra antes de produzir o restante.

## Implemente e confira

Aproveite o projeto existente. Para um site novo compatível com HTML, CSS e JavaScript estáticos, consulte [o modelo](modelo/index.html) e copie somente os arquivos pertinentes. O [guia de técnicas](referencias/tecnicas.md) explica a troca de temas, a transição do produto, os cartões e a seleção interativa. Use os recursos que correspondam ao briefing. Substitua textos, imagens SVG de exemplo, variantes e links antes da entrega. Mantenha conteúdo acessível sem JavaScript, com movimento reduzido e em telas pequenas.

Use o servidor do projeto ou [servir.mjs](scripts/servir.mjs) para a prévia local. Use [verificar.mjs](scripts/verificar.mjs) com Node 20+, Chrome e `playwright-core` para capturar os estados descritos em [Verificação](referencias/verificacao.md). Teste manualmente a troca de variante e a ação principal. Confira o enquadramento, os dados da embalagem e se as imagens comunicam mesmo com os textos ocultos. Se faltar uma dependência, use o navegador disponível para a verificação possível e informe o que ficou pendente.

© 2026 Enzo Barbatto — Sparo. Consulte [a licença original](LICENCA.md).
