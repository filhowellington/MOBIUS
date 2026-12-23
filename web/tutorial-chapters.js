// The stable IDs are also used to resume the guide in the account's local database.
export const chapters = [
  {
    id: 'inicio', section: 'Primeiros passos', title: 'Seu primeiro dia no MOBIUS', pose: 0,
    intro: 'Vamos acompanhar uma ideia desde a primeira anotação até uma tarefa com prazo. Primeiro, conheça os atalhos do seu espaço.',
    steps: [
      ['Entre no seu espaço', 'Na tela de acesso, use Criar conta para cadastrar seu e-mail e uma senha de pelo menos 10 caracteres. No próximo acesso, escolha Entrar. Cada conta tem seus próprios registros neste computador.'],
      ['Encontre as ferramentas', 'Os quatro primeiros atalhos abrem a Central, o Segundo Cérebro, as Atividades e o Modo de estudo. O quinto abre o menu de ferramentas. Para importar um texto, escolha Fontes locais nesse menu. No celular, abra o menu no alto à esquerda.'],
      ['Escolha seu caminho', 'Abra o tutorial pelo botão de interrogação. Escolha uma missão e pratique no seu espaço. O Mobi reconhece a ação e libera a próxima etapa.']
    ], link: '/#home', action: 'Abrir a Central pessoal'
  },
  {
    id: 'rotina', section: 'Seu espaço', title: 'Planeje a semana', pose: 1,
    intro: 'Imagine que você vai apresentar um trabalho na sexta. Comece registrando a próxima ação e reserve um momento para fazê-la.',
    steps: [
      ['Veja o que vence', 'Na Central pessoal, selecione um dia da semana. Abra uma tarefa para ajustar o prazo ou marque-a como concluída quando terminar.'],
      ['Encontre o que já existe', 'Pressione Ctrl+K ou abra Buscar. Digite um título ou uma ação, como “Criar projeto”. Use as setas para ver a prévia e Enter para abrir.'],
      ['Inicie uma sessão de foco', 'Em Modo de estudo, use Personalizar para escolher o método, a meta diária e a pose do Mobi. Informe o tempo de foco. Aceite a sugestão de pausa do Mobi, ajuste os minutos ou escolha Sem pausa. Para repetir o ciclo, marque Guardar método e tempos como meu padrão. Inicie o relógio. Em Histórico de estudo, use Filtrar período para conferir as sessões concluídas.']
    ], link: '/#home', action: 'Ver minha semana'
  },
  {
    id: 'paginas', section: 'Seu espaço', title: 'Monte um painel de estudo', pose: 2,
    intro: 'Uma página reúne os blocos que você quer consultar juntos. Uma matéria pode ter sua própria página com textos, tarefas e fontes.',
    steps: [
      ['Crie sua página', 'Use o + ao lado de Minhas páginas. Escolha uma página em branco ou um modelo e dê um nome que você reconheça.'],
      ['Organize os blocos', 'Abra Editar painel para adicionar, duplicar ou reordenar blocos. Dois blocos consecutivos de meia largura formam um par de colunas.'],
      ['Volte ao assunto', 'A página fica no menu. Se o espaço tiver a Central de estudos, abra a capa de uma matéria para consultar o conteúdo vinculado a ela.']
    ], link: '/#home', action: 'Abrir minhas páginas'
  },
  {
    id: 'projetos', section: 'Planejamento', title: 'Do projeto à primeira tarefa', pose: 3,
    intro: 'Use um projeto para reunir várias entregas. Cada tarefa pode ter seu próprio prazo e ainda pertencer ao mesmo projeto.',
    steps: [
      ['Crie o projeto', 'Em Projetos, crie um registro do tipo Projeto com o título “Apresentação de sexta”.'],
      ['Vincule uma tarefa', 'Em Atividades, use Registro. Escolha o tipo de tarefa, escreva “Preparar roteiro” e selecione o projeto no campo Projeto superior. Defina o prazo e salve.'],
      ['Acompanhe o andamento', 'Use Filtrar prazos para escolher o início e o fim do período e clique em Aplicar. Combine com matéria ou status. No Quadro, mova um cartão para atualizar a etapa.']
    ], link: '/#projects', action: 'Abrir Projetos'
  },
  {
    id: 'estudio', section: 'Criação', title: 'Desenhe uma atividade em blocos', pose: 1,
    intro: 'O estúdio é uma tela livre. Texto, planejamento e arquivos podem ficar lado a lado e ter ligações entre si.',
    steps: [
      ['Comece pelo bloco central', 'Abra Nova atividade. Na nova aba, dê um título à atividade e escolha a matéria ou o projeto superior.'],
      ['Monte o desenho', 'Clique no fundo pontilhado para inserir um texto, um planejamento ou um arquivo. Arraste o bloco para reposicionar e puxe a alça lateral até outro bloco para ligá-los. O menu Editar também permite conectar blocos.'],
      ['Grave a atividade', 'Use a mão para deslocar o desenho e a roda para ajustar o zoom. Clique em Salvar ou pressione Ctrl+S antes de fechar a aba.']
    ], link: '/studio.html', action: 'Experimentar o estúdio'
  },
  {
    id: 'calendario', section: 'Planejamento', title: 'Encontre uma entrega pela data', pose: 2,
    intro: 'O Calendário lê os prazos das atividades. A tarefa criada para a apresentação também aparece no dia da entrega.',
    steps: [
      ['Defina um prazo', 'Abra o registro em Atividades, escolha uma data no campo de prazo e salve.'],
      ['Localize a tarefa', 'Abra Calendário pelo menu. Navegue até o mês da entrega e procure o título no dia escolhido.'],
      ['Replaneje', 'Para adiar a entrega, altere a data no registro e salve. O calendário e a lista de tarefas passam a mostrar o novo prazo.']
    ], link: '/#agenda', action: 'Abrir Calendário'
  },
  {
    id: 'rede', section: 'Conhecimento', title: 'Siga uma conexão no Segundo Cérebro', pose: 3,
    intro: 'Uma matéria, suas atividades e os arquivos vinculados podem ser explorados como pontos de uma rede.',
    steps: [
      ['Entre na Rede', 'Abra Segundo Cérebro e escolha Rede. Arraste o fundo para percorrer o mapa. A roda aproxima ou afasta e o botão de porcentagem reenquadra a vista.'],
      ['Inspecione um ponto', 'Selecione um ponto para ver o que ele representa. Abra-o no editor para trabalhar nele. Se estiver começando com um mapa vazio, use a opção para criar a primeira nota.'],
      ['Edite os vínculos', 'Em Blocos, organize notas e anexos. Use Explorar vínculos em um assunto para entrar no próximo nível e Salvar para gravar o desenho.']
    ], link: '/studio.html?space=brain&view=network', action: 'Explorar a rede'
  },
  {
    id: 'quadro', section: 'Conhecimento', title: 'Rascunhe no Quadro livre', pose: 1,
    intro: 'Use cartões soltos para comparar ideias antes de decidir quais delas vão virar tarefas.',
    steps: [
      ['Crie dois cartões', 'Em Quadro livre, clique duas vezes no fundo para adicionar um cartão. Escreva uma ideia e crie outro cartão com uma ideia relacionada.'],
      ['Ligue os cartões', 'Arraste uma alça até o outro cartão ou use Conectar. Para organizar o desenho, mova o cartão com o ponteiro ou com as setas do teclado.'],
      ['Aproveite o rascunho', 'Abra um cartão para transformá-lo em tarefa. Na barra do Mobi, busque fontes locais. Com uma IA conectada, faça uma pergunta e revise a resposta antes de criar um cartão.']
    ], link: '/#free', action: 'Abrir o Quadro livre'
  },
  {
    id: 'fontes', section: 'Biblioteca', title: 'Guarde e encontre uma fonte', pose: 2,
    intro: 'Importe o material que vai usar na apresentação para conseguir localizar um trecho e voltar ao documento original.',
    steps: [
      ['Importe o documento', 'Em Fontes locais, escolha Importar arquivo e selecione um PDF, DOCX ou TXT de até 24 MiB.'],
      ['Procure uma expressão', 'Em Buscar trechos, digite palavras que aparecem no documento. A busca funciona neste computador e pode ser usada sem conectar uma IA.'],
      ['Confira a origem', 'Abra um resultado para ver a página, o parágrafo ou a linha. Se um PDF escaneado indicar que requer OCR, importe uma cópia com texto reconhecido.']
    ], link: '/#sources', action: 'Abrir Fontes locais'
  },
  {
    id: 'conectar-ia', section: 'Assistente de IA', title: 'Conecte seu provedor de IA', pose: 4,
    intro: 'O MOBIUS pode conversar com um modelo pela internet usando a chave de um provedor como OpenAI, Anthropic, Gemini, Kimi ou DeepSeek.',
    steps: [
      ['Prepare o acesso', 'No painel de API do provedor escolhido, crie uma chave e confira qual identificador de modelo está disponível para sua conta. O uso pode consumir créditos do provedor.'],
      ['Configure no MOBIUS', 'Abra Assistente de IA → Conectar provedor. Escolha o mesmo provedor, cole a chave no campo reservado e informe o identificador exato do modelo. Guarde a chave fora das mensagens do chat.'],
      ['Envie a primeira mensagem', 'Verificar e conectar testa o modelo. Depois da confirmação, abra Conversa e envie sua pergunta. Em caso de erro, confira o provedor, a chave, o modelo e os créditos. A chave fica na memória do servidor até desconectar, sair da conta ou encerrar o programa.']
    ], link: '/#agent', action: 'Abrir o Assistente de IA'
  },
  {
    id: 'consultar-ia', section: 'Assistente de IA', title: 'Converse e confira as fontes', pose: 1,
    intro: 'Escolha Conversa para discutir uma ideia e Consultar o espaço para investigar o que está nos seus documentos.',
    steps: [
      ['Converse sobre um assunto', 'Em Conversa, experimente “Como posso organizar uma apresentação de cinco minutos?”. O provedor recebe sua mensagem e até doze mensagens anteriores da conversa.'],
      ['Faça uma pergunta aos registros', 'Em Consultar o espaço, pergunte, por exemplo, “Quais são os prazos citados no roteiro?”. Com a IA conectada, a pergunta e até cinco trechos encontrados seguem ao provedor.'],
      ['Confira antes de usar', 'Abra as citações e leia o trecho original. Sem um provedor conectado, a consulta ainda encontra os trechos locais.']
    ], link: '/#agent', action: 'Consultar minhas fontes'
  },
  {
    id: 'propostas', section: 'Assistente de IA', title: 'Revise uma alteração sugerida', pose: 4,
    intro: 'O assistente pode preparar uma alteração no seu espaço. Você decide se a proposta será aplicada.',
    steps: [
      ['Escolha o que fazer', 'Em Propor alteração, escolha Criar página, Registrar tarefa ou Organizar nota.'],
      ['Descreva um pedido', 'Com um provedor conectado, use Descrever pedido. Experimente “Crie uma página para as referências da apresentação”. Essa opção envia o pedido e os títulos e identificadores de páginas e notas.'],
      ['Confira o destino', 'Leia a proposta e verifique o registro que ela vai criar ou alterar. Aprove apenas se o conteúdo e o destino estiverem corretos.']
    ], link: '/#agent', action: 'Abrir as propostas'
  },
  {
    id: 'backup', section: 'Sua conta', title: 'Guarde uma cópia do seu espaço', pose: 5,
    intro: 'Ao terminar um projeto, você pode guardar o material e voltar a ele depois.',
    steps: [
      ['Exporte seus dados', 'Em Configurações, clique em Exportar backup e guarde o arquivo ZIP. Ele inclui o conteúdo do espaço e os anexos. A chave da IA fica fora da cópia.'],
      ['Restaure quando precisar', 'Em Restaurar arquivo, selecione um backup do MOBIUS. A restauração substitui o conteúdo atual. Exporte uma cópia antes se quiser conservá-lo.'],
      ['Encerre a sessão', 'Use Desconectar conta ao terminar. No próximo acesso, abra Tutorial para retomar a trilha ou consultar os capítulos do guia.']
    ], link: '/#settings', action: 'Abrir Configurações'
  }
];
