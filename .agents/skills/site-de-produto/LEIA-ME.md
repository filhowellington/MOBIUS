# Site de Produto no Codex

Adaptação para Codex da skill de Enzo Barbatto (Sparo). Ela orienta a criação de vitrines centradas em um produto, com um modelo HTML, troca de variantes e scripts opcionais de imagem e verificação.

Para usar no Codex, mantenha a pasta completa `site-de-produto` dentro de `.agents/skills/` na raiz do projeto. Em uma nova conversa no projeto, peça:

> Use $site-de-produto para criar uma vitrine a partir das fotos que já tenho, com troca de variantes e um link para comprar.

Os scripts usam Node.js 20 ou superior. O processamento de imagens usa `sharp`. A captura automática usa Chrome e `playwright-core`. Para gerar imagens pelo AI Studio, consulte [a referência de imagens](referencias/imagens.md) e aprove o custo antes da execução. Consulte [as instruções da skill](SKILL.md) e [a licença original](LICENCA.md).
