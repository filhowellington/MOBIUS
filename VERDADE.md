# MOBIUS · base da apresentação

- A ação principal é **Criar conta**, que abre `/login.html?modo=cadastro`. A apresentação não transmite dados. O cadastro local requer JavaScript, e-mail e senha de pelo menos dez caracteres. A opção de entrar continua em `/index.html`. Fontes em `web/login.js`, `web/login.html` e `server.mjs`.
- O produto é um espaço pessoal para estudos, arquivos, atividades e projetos que roda localmente no Windows x64. As contas têm dados separados no computador. É possível exportar backup. Fontes em `README.md`, `server/storage.mjs` e `tools/package-windows.ps1`.
- Diferencial demonstrável em `web/studio.js`, `web/network.js` e `web/ui.js` — do mapa de um assunto é possível voltar ao bloco original e acompanhar a atividade. O modo de estudo tem foco e pausa configuráveis e funciona sem modelo de IA. A IA é opcional e usa um provedor externo escolhido pelo usuário.
- Material visual fornecido pelo projeto em `web/brand/`, paleta de cinco cores e fita paramétrica e mãos tipográficas de `web/hero-art.js`. O caderno da Lua é um exemplo interativo isolado e não grava dados no espaço.
- Não há preço, horário comercial, canal de vendas, depoimentos ou indicadores de adoção confirmados. A licença MIT não determina o custo de serviços externos. Nenhuma promessa comercial, avaliação ou prova social adicionada.
- Dúvidas respondidas em Perguntas — funcionamento local, backup, conexão entre blocos, uso de IA e estudo. Não há pendência de destino da ação.

## Espaço interno

O acesso oferece Entrar ou Criar minha conta conforme a situação local. A fita traz um exemplo ilustrativo, sem salvar nada. Depois do acesso, os totais, tarefas e próximos prazos vêm dos registros do próprio espaço em web/ui.js e web/overview.js. O mapa e o estúdio leem a mesma base. As vistas protegidas dependem de JavaScript. O teste usa uma conta descartável em uma base separada. Não há envio de mensagens ou tentativa de conexão com chaves reais.

A marca MOBIUS usa a assinatura fornecida pelo projeto. A superfície do fundo foi desenhada em web/brand/fluxo.svg e representa a continuidade entre blocos. O efeito de vidro é implementado para a web. A navegação compacta e os indicadores de projetos usam os mesmos identificadores e vínculos do espaço, sem migração de dados.
