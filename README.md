# MOBIUS

Um espaço pessoal de estudos, projetos, tarefas e documentos em português do Brasil. A edição 1.9.2 reúne a Central pessoal, o Modo de estudo com Mobi e o planejador semanal em um aplicativo web local para Windows x64.

## Executar a partir do GitHub

Na pasta do projeto, use Node.js 24.13 ou mais recente. No Windows, abra `iniciar.cmd` ou execute `.\iniciar.cmd` no PowerShell. Em outros sistemas use `node server.mjs` e abra [o site local](http://127.0.0.1:8765). O servidor usa os módulos locais de `vendor` e não exige instalação de dependências de desenvolvimento.

Rode `node --test tests/*.test.mjs` para verificar o projeto. O teste opcional `node tools/check-trails.mjs` usa Chrome e Playwright para praticar no estúdio e no Segundo Cérebro com uma conta temporária.

Este repositório guarda o aplicativo. As contas, os anexos pessoais e o progresso dos usuários ficam no computador que executa o servidor. Os vídeos e as músicas têm condições de uso próprias, descritas em [Licenças](LICENCAS.md).

## Interface e navegação

Na página de apresentação, **Assistir ao filme** abre o vídeo de 31,6 segundos. A reprodução usa um MP4 local e o download só começa quando você abre o player. Use o botão de fechar ou Esc para voltar. As notificações ilustram os e-mails do Mobi com dados de exemplo.

O controle de contraste no cabeçalho público e nos rodapés de acesso e do painel alterna entre claro e escuro. A escolha fica neste navegador. Os controles usam superfícies sólidas e respeitam a preferência de movimento reduzido do dispositivo.

Em **Calendário**, clique no período para escolher mês e ano. Use as rodas de seleção ou as setas do teclado. No **Modo de estudo**, abra **Personalizar** e arraste os controles de foco, pausa e meta diária ou digite os valores exatos.

## Personalizar o Mobi

Na Central pessoal, abra **Lojinha** ao lado do Mobi. Também é possível acessar a loja pela sacola nas Trilhas e em **Configurações → Loja do Mobi**. O robô do MOBIUS tem seis poses, acompanha o cursor e cobre os olhos durante a digitação da senha. Escolha a pose de estudo em **Modo de estudo → Personalizar**.

Cada missão inédita rende 10 XP e duas gemas. Cada tarefa concluída rende 5 XP e uma gema, uma vez por tarefa. Experimente acessórios, roupas e animações antes de gastar as gemas. O XP não diminui. Trocar itens já adquiridos é grátis. Os ganhos e compras ficam na conta local, fora do arquivo de backup do espaço. Ao restaurar em outra conta, itens sem aquisição voltam ao padrão.

Toque no personagem para ver suas reações. Ele acompanha o foco, a pausa, as respostas do assistente e a conclusão de missões. No mapa das trilhas, toque no Mobi para abrir a etapa atual. As animações respeitam a preferência do sistema por movimento reduzido.

## Busca, prazos e estudo

- Abra **Buscar** ou pressione **Ctrl+K**. Digite uma ação, título ou palavra. Use as setas para conferir a prévia e Enter para abrir. Esc fecha a busca.
- Na Central, alterne entre **Visão geral**, **Hoje** e **Próximos 7 dias**. Em Atividades, clique em **Filtrar prazos** e escolha o primeiro e o último dia e clique em **Aplicar**. O filtro inclui as duas datas e vale para Tabela e Quadro. Use **Limpar** para ver também os registros sem data.
- Em **Modo de estudo → Histórico de estudo**, filtre as sessões concluídas por período. As conquistas e metas permanecem iguais.
- No **Quadro livre**, consulte fontes locais pela barra do Mobi. Com uma IA conectada, a barra envia uma pergunta por vez ao provedor da conta. Os cartões não acompanham a pergunta. Você pode revisar e salvar uma resposta como cartão.

- Em **Projetos**, escolha **A fazer**, **Em curso** ou **Concluído** para filtrar os projetos pela etapa. Volte a **Todos** para ver a lista completa.

## Navegação

No computador, passe o ponteiro ou use Tab sobre os botões redondos para ler o nome de cada destino. Os cinco botões flutuantes abrem a Central pessoal, o Segundo Cérebro, as Atividades, o Modo de estudo e o menu completo. O menu reúne a busca, as demais ferramentas, suas páginas e o temporizador. No celular, abra o menu no canto superior esquerdo ou use os atalhos na parte inferior. Em Atividades, a mesma tabela se adapta ao celular e permite limpar os filtros sem mudar a ordem dos registros.

## Conhecer o produto

Acesse **[Apresentação](http://127.0.0.1:8765/apresentacao)** com o servidor aberto, inclusive se você já estiver conectado. Em **[Explorar](http://127.0.0.1:8765/explorar)**, escolha a ferramenta que deseja abrir. Se estiver desconectado, entre na sua conta para continuar.

## Abrir no Windows

1. Extraia o ZIP inteiro em uma pasta.
2. Entre em **MOBIUS** e abra **iniciar.cmd**. O pacote inclui o executável do Node.js e as dependências da aplicação.
3. O navegador abre o seu [espaço local](http://127.0.0.1:8765). Deixe o terminal aberto durante o uso. Pressione **Ctrl+C** no terminal para encerrar.

Na apresentação, arraste **Deslize para começar** até o fim ou ative o link com clique ou Enter. Na tela de acesso, você também pode alternar entre **Entrar** e **Criar conta**. Use uma senha de pelo menos 10 caracteres. Cada e-mail tem seu próprio espaço neste computador. A conta original mantém o banco existente. As novas contas têm bancos próprios na pasta ao lado dele, com o sufixo `.accounts`. Para encerrar a sessão, abra **Configurações → Desconectar conta**. O cadastro fica no banco local e os backups exportam apenas o conteúdo do espaço.

O workspace padrão fica em `%LOCALAPPDATA%\MOBIUS\workspace.sqlite3`. Quem já usa a alfa pode encerrar o servidor antigo e abrir o novo na mesma conta do Windows. As capas usam cores da identidade MOBIUS. O banco e os backups contêm os dados e os anexos em formato aberto, sem criptografia própria.

Para experimentar a central pessoal com dados fictícios em outro banco, abra o terminal na pasta extraída e execute:

```bat
runtime\node.exe server.mjs --open --port 8766 --data "%LOCALAPPDATA%\MOBIUS\demonstracao.sqlite3"
```

Acrescente `--blank` ao criar um banco se preferir uma página vazia. A opção **Configurações → Carregar exemplo** substitui o espaço em uso após confirmação.

## Estudar com Mobi

Na Central pessoal, **Estudar** abre o mesmo cronômetro da barra lateral. Em **Modo de estudo → Personalizar**, escolha Pomodoro, Foco profundo, Revisão ativa ou Meu ritmo. Ao informar o tempo de foco, o Mobi sugere um minuto de pausa a cada cinco de estudo, arredondado entre 1 e 30 minutos. Clique em **Usar sugestão**, informe outra duração ou escolha **Sem pausa**. A escolha vale para o ciclo atual de foco e intervalo. Marque **Guardar método e tempos como meu padrão** para repetir nas próximas sessões. Meta diária e pose são preferências da conta. Uma sessão de foco completada conta para as conquistas. Pausar e retomar conserva o tempo restante.

## Lembretes por e-mail

Em **Configurações → E-mails do Mobi**, cada conta escolhe lembretes de prazo e comemorações de meta diária. As mensagens vão ao e-mail cadastrado. O relógio do computador determina a data. O MOBIUS verifica os eventos a cada minuto enquanto o servidor está em execução, mesmo com a aba fechada.

Para habilitar a entrega, configure no ambiente do processo `RESEND_API_KEY` com uma chave de envio do Resend e `MOBIUS_EMAIL_FROM` com um remetente do seu domínio verificado. Reinicie o MOBIUS após configurar. As preferências começam desativadas. Cada atividade gera um lembrete ao entrar na janela de hoje ou amanhã, e cada meta gera uma comemoração por dia.

## Tutorial guiado

Abra **Trilhas do Mobi** no cartão da Central pessoal ou pelo botão **?**. Escolha uma das quatro trilhas e inicie uma missão. O Mobi acompanha uma missão por vez no espaço e no estúdio, inclusive em outras abas. Os registros que você criar são reais. O servidor reconhece a ação concluída, concede 10 XP na primeira vez e ativa a próxima etapa. Cada trilha completa vale uma medalha. Salvar sem mudanças, responder ao questionário antigo ou carregar exemplos não concede XP. O progresso anterior continua válido.

Toque no Mobi para recolher ou abrir as instruções. **Pausar** interrompe o acompanhamento até você retomar a missão. **Guia completo** mantém a posição de leitura separada das missões. Para praticar sem uma chave de IA, prepare uma proposta local, consulte um texto importado e revise uma proposta. Com um provedor conectado, as mensagens e os trechos consultados podem ser enviados a ele.

## Criar no estúdio e organizar assuntos

**Nova atividade** abre o estúdio em outra aba. No fundo pontilhado, clique para inserir texto, arquivo ou planejamento. Arraste um bloco para movê-lo ou arraste a alça lateral até outro para conectá-los. A mão desloca a tela e a roda ajusta o zoom. O menu **Editar** também conecta blocos pelo teclado. Selecione **Salvar** ou pressione **Ctrl+S** para gravar a atividade e seu desenho.

O bloco **Atividade** permite definir título, matéria e projeto superior. O **Segundo Cérebro** reúne cada assunto, seus projetos, atividades, notas e arquivos. No mapa, selecione um assunto e use **Explorar vínculos** para navegar entre os níveis. Adicione notas e anexos, arraste os blocos e salve o mapa com **Ctrl+S**. Use **Editar no estúdio** para abrir a atividade original. Arquivos importados entram imediatamente na biblioteca local. O botão **Salvar** grava a posição e o vínculo do arquivo na atividade.

No Segundo Cérebro, **Rede** abre um campo navegável. Arraste o fundo para percorrê-lo, mova um ponto para reorganizar a vista ou use a roda para aproximar um assunto. O botão de porcentagem reenquadra a rede. Em um mapa vazio, selecione uma ação para criar sua primeira nota, plano ou anexo. Selecione um ponto para ver seu nome e use **Abrir no editor** para trabalhar no bloco. A aba **Blocos** retorna ao desenho em edição.

## Trabalhar no painel

A **Central pessoal** reúne tarefas, próximos prazos e projetos. O resumo **Esta semana** conta as tarefas com prazo de segunda a domingo e quantas foram concluídas. Abra **Projetos** pelo menu para criar ou editar um projeto. A prévia do editor acompanha o título e a capa escolhidos. As ferramentas compartilham a navegação, a busca e a base de registros.

| Ação | Onde fazer |
| --- | --- |
| Planejar o dia | Na **Central pessoal**, escolha um dia da semana, abra uma tarefa para editar ou marque-a como concluída. O progresso acompanha as alterações. |
| Capturar uma ideia ou tarefa | Use a barra de captura ou **Nova atividade**. Título, matéria, status e prazo também podem ser editados pela base de registros. |
| Estudar por matéria | Na **Central de estudos**, abra uma capa para consultar atividades e notas vinculadas à matéria. |
| Fazer uma sessão de foco | Na barra lateral, alterne entre **Foco** e **Intervalo**. Inicie, pause ou reinicie o relógio. O vencimento fica salvo no workspace e sobrevive ao fechamento da página. |
| Montar um painel | Use o **+** em **Minhas páginas** para escolher um modelo ou uma página em branco. Em **Editar painel**, duplique, adicione blocos e altere a ordem. Configure dois blocos consecutivos com meia largura para formar colunas. |
| Alterar a aparência | Use o botão de ajustes na capa ou abra **Editar painel → Página e aparência**. Escolha a capa da página e o tema Papel, Névoa ou Areia do espaço. |
| Trabalhar com registros | Na **Base de registros**, edite linhas, configure propriedades e filtre por matéria, tipo ou status. O calendário e as listas de tarefas usam os mesmos registros. |
| Mudar um registro de etapa | Na base, alterne de **Tabela** para **Quadro**. Arraste o cartão para outra coluna ou escolha o status no próprio cartão. |
| Pensar no quadro | Adicione e conecte cartões. Arraste-os ou use as setas do teclado. **Shift + seta** faz movimentos maiores. Abra o cartão para vinculá-lo a uma página ou transformá-lo em tarefa com prazo. |
| Editar nós no canvas | No **Quadro livre**, clique duas vezes no fundo para criar um cartão. Arraste a alça de um nó até outro para ligá-los. **Shift + arraste** sobre uma linha seleciona a ligação para remoção. O botão **Conectar** oferece os mesmos vínculos e a remoção pelo teclado. |
| Pesquisar nos documentos | Em **Fontes locais**, importe PDF, DOCX ou TXT. Use **Ctrl+K** para procurar uma expressão. Abra o resultado para localizar página, parágrafo ou linha e acessar o original. |

## Fontes, agente e backup

A busca local usa o índice textual FTS5 do SQLite. Edições e exclusões atualizam os trechos na mesma transação dos dados. A busca é lexical. Um sinônimo pode precisar de outra consulta. Cada original pode ter até 24 MiB. Um PDF escaneado requer OCR externo.

Em **Assistente de IA → Conectar provedor**, escolha seu provedor (OpenAI, OpenRouter, Anthropic, Gemini, DeepSeek, Kimi, xAI ou OpenCode), cole a chave e informe o identificador exato do modelo disponível na sua conta. A chave fica na memória do servidor e é descartada ao desconectar, sair ou encerrar o aplicativo. Ela não entra nos backups. O botão **Verificar e conectar** envia uma mensagem curta para testar o modelo e a chave. Para outros serviços com Chat Completions e autenticação Bearer, escolha **Personalizado** e informe a URL base HTTPS. No OpenCode, selecione um modelo com endpoint de Chat Completions.

O chat envia a mensagem e até doze mensagens anteriores. Em **Consultar o espaço**, a pergunta e até cinco trechos recuperados seguem ao provedor quando há uma chave configurada. As citações são verificadas no texto original. **Descrever pedido** envia o pedido e os títulos e identificadores das páginas e notas. Qualquer proposta exige aprovação antes de alterar os dados. A busca continua disponível offline.

Em **Configurações → Exportar backup**, salve o ZIP do seu espaço. **Restaurar arquivo** valida o pacote e os originais antes de substituir o estado atual e reconstruir o índice. Um backup de dados e o ZIP de distribuição do programa têm conteúdos e finalidades diferentes.

## Desenvolvimento

O servidor usa JavaScript em módulos ES e o SQLite nativo do Node.js. O navegador executa HTML, CSS e JavaScript locais. As capas WebP, os ícones e os estilos acompanham o aplicativo. O programa serve apenas em loopback. A edição usa uma revisão do workspace para detectar gravações concorrentes.

```sh
npm ci --legacy-peer-deps
npm start -- --open
npm test
```

O pacote Windows foi preparado com Node.js 26.13.0 x64. Para reproduzir o ZIP em Windows, rode `tools/package-windows.ps1` pelo PowerShell na árvore de desenvolvimento. O script prepara a distribuição em `dist` e inclui os avisos da versão exata do Node utilizada.

O teste opcional `node tools/check-browser.mjs` usa Playwright para abrir o Chrome e um banco temporário. Defina `MOBIUS_PLAYWRIGHT` para a instalação de Playwright e `MOBIUS_CHROME` para seu executável Chrome, ou use a instalação padrão do Playwright. Para testar uma distribuição extraída, defina `MOBIUS_APP_DIR` para a pasta que contém `iniciar.cmd`. O teste cobre a navegação em janelas largas e estreitas, gravações com reinício do servidor, importação, busca, aprovação e bloqueio de requisições externas da interface.

Os créditos do código, das capas e das dependências estão em [LICENCAS.md](LICENCAS.md).
