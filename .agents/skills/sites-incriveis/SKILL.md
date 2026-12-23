---
name: sites-incriveis
description: Crie ou adapte páginas com narrativa visual guiada pela rolagem (scrollytelling), como landing pages, sites institucionais e portfólios com cenas interativas. Use quando a rolagem deve controlar a progressão da história e dos efeitos, inclusive ao transformar um site existente.
---

# Sites Incríveis

## Planeje a experiência

1. Aproveite o briefing, o site existente e os materiais fornecidos. Consulte [Roteiro de entrevista](referencias/entrevista.md) e pergunte apenas o que muda a direção da página, em especial o público, a ação final, a emoção e os materiais disponíveis. Registre o briefing no formato solicitado ou resuma as decisões junto à implementação.
2. Organize a história em cenas. Para cada uma, defina o que o visitante vê, sente e entende. Varie a intensidade, escolha um pico e proponha uma interação ligada ao assunto do site. Consulte [Direção visual](referencias/design.md) para escolher composição, hierarquia, tipografia e cor. Se o projeto já usa [um registro de construções](construcoes.md), consulte-o para evitar repetir a abertura, o pico, a interação, a paleta ou a estrutura.
3. Preserve informações e ações reais, como preços, links e textos que o pedido manda manter. Use o ambiente e a estrutura do projeto. Ao aproveitar o motor deste pacote, copie [o JavaScript](motor/sites-incriveis.js) e [o CSS](motor/sites-incriveis.css), mantenha os avisos de autoria e configure apenas os efeitos necessários com os atributos da [referência de animações](referencias/animacoes.md). Consulte [a demonstração](modelos/exemplo.html) para ver a ligação entre marcação, motor e estilos. Implemente interações específicas no código da página.
4. Mantenha rolagem nativa, texto selecionável e HTML semântico. Faça a sequência comunicar mesmo com movimento reduzido. Use efeitos mais leves no celular quando o espaço ou o custo da animação limitar o efeito original. Use vídeo controlado pela rolagem quando houver um arquivo adequado e o movimento ajudar a contar a história.

## Verifique a página

Sirva o diretório público do projeto com o comando de desenvolvimento existente ou com [servir.mjs](scripts/servir.mjs). Use [verificar.mjs](scripts/verificar.mjs) a partir da raiz do site quando Node, Chrome e `playwright-core` estiverem disponíveis. A [referência de verificação](referencias/verificacao.md) descreve os passos e o que observar nas capturas.

Revise desktop, celular e movimento reduzido. Confira entrada e saída das cenas, contraste durante a transição, conteúdo recortado e chamada final. Se faltar uma dependência, use o navegador disponível para a verificação possível e informe quais condições ficaram pendentes. Na entrega, indique o que mudou e o que foi verificado.

© 2026 Enzo Barbatto — Sparo. Consulte [a licença original](LICENCA.md).
