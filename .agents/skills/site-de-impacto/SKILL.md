---
name: site-de-impacto
description: "Redesenha sites e landing pages curtas com identidade visual própria e uma ação principal concluível ou encaminhada na primeira tela do celular. Use para refazer um site, criar uma página de impacto para um negócio ou melhorar a conversão sem inventar informações."
---

# Site de Impacto

Adaptação para uso no ChatGPT/Codex. Autor original: **Enzo Barbatto — Sparo Automações (© 2026)**. Use esta skill para redesenhar uma página em torno de uma ação, não para scrollytelling longo nem para uma vitrine centrada em variantes animadas de produto. Leia [as técnicas](references/tecnicas.md) só quando precisar escolher ou implementar um efeito.

## 1. Diagnóstico e fonte da verdade

Leia o site, os anexos e o pedido antes de escolher a solução. Registre em `VERDADE.md`: ação principal, fonte dos fatos relevantes, oferta, preços, horários, canais, depoimentos verificáveis, o diferencial mais específico do negócio e dúvidas. Nunca invente preço, contato, estoque, disponibilidade, avaliações, selos ou prova social. Não copie dados pessoais desnecessários para o projeto.

Se uma dúvida mudar o objetivo, os dados ou o destino do trabalho, pergunte antes de construir: no máximo quatro perguntas objetivas, juntas, com recomendação quando pertinente. Não peça aprovação de gosto para cada escolha de design. Se o pedido disser “sem perguntas” ou “num prompt só”, prossiga com hipóteses reversíveis e declare-as; dados não confirmados continuam de fora. Se o canal real de conversão não estiver confirmado, entregue uma prévia claramente identificada, sem simular envio bem-sucedido.

## 2. Ideia e direção de arte

Escolha uma ação principal: agendar, reservar, pedir orçamento ou comprar, conforme o negócio. Encontre um objeto ou gesto específico da operação e torne-o parte da escolha, não um enfeite. Faça o teste da troca: se o mesmo conceito funcionaria sem alterações para qualquer concorrente, torne-o mais específico. No topo do HTML, registre como comentário: ideia, momento-assinatura, tese e o que cabe na primeira tela.

Defina paleta, tipografia, contraste, textura e hierarquia a partir do negócio. Use um acento forte, tipografia expressiva e composição própria para celular. Ilustre em CSS, SVG ou canvas quando isso ajudar a explicar a ação; aceite fotos reais fornecidas pelo negócio, sem imagem gerada ou foto de banco para esta proposta. Evite slogans genéricos, métricas decorativas, grades repetidas e animações que não comunicam nada.

## 3. Primeira tela e página curta

- Em **390 × 844**, sem rolar: o visitante entende a oferta, vê o preço quando confirmado, encontra todas as escolhas necessárias e o CTA principal. Confirme também em uma largura menor, sem esmagar a tipografia. Não esconda escolha necessária abaixo da dobra para fazer o CTA caber.
- A ação pode ser iniciada ou encaminhada ali. Abrir um WhatsApp com texto pronto não confirma envio, pedido, pagamento nem reserva. Não finalize transações ou envie mensagens durante testes.
- A interação mais forte deve responder à escolha. Nada de prender a rolagem. Limite a página a **cinco alturas de tela no celular**: além do topo, até três blocos curtos de apoio e rodapé. Priorize prova real, oferta complementar e história relevante, nessa ordem quando fizer sentido.
- Um CTA fixo no celular é opcional e nunca pode cobrir uma escolha; se existir, deve usar o mesmo estado e destino do CTA principal. Ao montar a mensagem, omita campos opcionais vazios e codifique o texto. Se faltar escolha obrigatória, não encaminhe um pedido incompleto.
- Use indicação de horário real só quando a fonte confirmar fuso, dias, horários e exceções suficientes. Não confunda horário de funcionamento com disponibilidade. Sem dados seguros, mostre apenas o horário informado ou omita o recurso.

## 4. Implementação

Para um projeto novo, prefira `index.html`, `estilo.css` e `app.js`, sem build. Ao editar, preserve a stack e a estrutura do projeto existente, salvo pedido em contrário. Use HTML semântico, um H1, controles rotulados, teclado, foco visível, contraste e texto alternativo apropriado. Garanta leitura e navegação sem JS; use link real ou formulário funcional como fallback adequado ao objetivo, sem fingir que um pedido customizado foi transmitido. A animação é aprimoramento: se GSAP não carregar ou se houver movimento reduzido, nada essencial some. GSAP/ScrollTrigger, se usados em projeto estático, podem ser fixados na versão do exemplo. Consulte [as técnicas](references/tecnicas.md); não empilhe efeitos. Se usar os scripts locais para checar a primeira dobra, marque a oferta, os controles indispensáveis e o CTA com `data-primeira-dobra`; marque o CTA inline também com `data-acao-principal`. Não marque uma duplicata fixa como substituto para o CTA inline.

Se o trabalho for um **ChatGPT Site**, use o editor e a prévia do projeto. Não trate os scripts locais como requisito de publicação: eles só atendem um projeto de arquivos onde houver Node.js e navegador. Não hospede o servidor de prévia publicamente.

## 5. Duas voltas de verificação

1. Abra a prévia, confira desktop 1440 × 900 e celular 390 × 844, capture a primeira dobra sem rolar e acompanhe a página até o fim. Confira também movimento reduzido e navegação sem JS, além de teclado, contraste, vazamento lateral e erros de console.
2. Corrija os problemas, repita nas mesmas condições e abra as imagens novamente. Teste o CTA com o mínimo obrigatório e com todos os opcionais preenchidos, **sem enviar**. Confirme visualmente que **todos** os controles necessários e o CTA cabem por inteiro na primeira dobra: o verificador mede as caixas marcadas e encontra alguns candidatos, mas não prova que os controles estejam desobstruídos nem que o fluxo funcione. O detector de links sinaliza vazios e `#`; não confirma disponibilidade de links externos.

Use os scripts [servir.mjs](scripts/servir.mjs) e [verificar.mjs](scripts/verificar.mjs) para código local, a partir da pasta do site, com `playwright-core` disponível nessa pasta, em uma pasta ancestral ou junto do verificador:

```sh
node "<skill>/scripts/servir.mjs" --pasta . --porta 4700
node "<skill>/scripts/verificar.mjs" --url http://127.0.0.1:4700 --saida verificacao
```

Rode em terminais separados. O servidor exige Node.js; a captura automatizada exige Chrome/Chromium e `playwright-core`. Leia `RELATORIO.md` e abra as imagens. Se faltar algum recurso, use a prévia e inspecione o que estiver disponível; declare explicitamente o que não pôde testar. Não alegue auditoria ou aprovação automática.

## 6. Entrega

Informe o objetivo, a ideia, o caminho da primeira tela, o que foi testado de fato e as decisões assumidas. Identifique integrações pendentes ou funcionais apenas em prévia. Se for ChatGPT Site, linke o título do Site e mantenha a entrega breve.
