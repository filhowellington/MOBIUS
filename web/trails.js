export const trails = [
  {id:'inicio', short:'Início', title:'Primeiros passos', goal:'Organize seu espaço', icon:'compass', medal:'Explorador', pose:0, steps:['inicio','rotina','paginas']},
  {id:'planejar', short:'Planejar', title:'Planejamento', goal:'Do projeto à entrega', icon:'calendar', medal:'Estrategista', pose:2, steps:['projetos','estudio','calendario']},
  {id:'conectar', short:'Conectar', title:'Conhecimento', goal:'Conecte suas ideias', icon:'nodes', medal:'Conector', pose:3, steps:['rede','quadro','fontes','backup']},
  {id:'ia', short:'IA', title:'Assistente de IA', goal:'Trabalhe com o Mobi', icon:'spark', medal:'Investigador', pose:4, steps:['conectar-ia','consultar-ia','propostas']}
];
export const xpPerMission = 10;
// One outcome per mission. The server checks the operation, never a button click.
function mission(name,icon,title,href,action,steps,pose=1){
  return {name,icon,title,href,action,steps,pose};
}
export const missions = {
  inicio:mission('Atividade','home','Crie sua primeira tarefa','/studio.html','Criar atividade',[
    'Dê um nome à tarefa, como “Revisar o capítulo 1”.',
    'Mantenha o tipo Tarefa e toque em Salvar. Você também pode criar a tarefa em Atividades.'
  ],0),
  rotina:mission('Hora de focar','clock','Comece uma sessão de foco','/#study','Abrir estudo',[
    'Em Personalizar, escolha quanto tempo você quer estudar.',
    'Selecione Foco e inicie a sessão. Se o relógio já estiver rodando, pause e retome.'
  ],4),
  paginas:mission('Seu painel','grid','Personalize o seu espaço','/#home','Abrir central',[
    'Na Central pessoal, selecione Editar painel e Adicionar bloco.',
    'Escolha um bloco e salve. Criar uma nova página também vale.'
  ],2),
  projetos:mission('Um projeto','folder','Crie um projeto','/studio.html?group=Projeto','Criar projeto',[
    'Dê um nome a uma entrega que reúna várias tarefas.',
    'Confira se o tipo é Projeto e salve o novo registro.'
  ],2),
  estudio:mission('Nota em bloco','edit','Escreva no estúdio','/studio.html','Abrir estúdio',[
    'Dê um título à atividade e feche as propriedades. Abra o bloco Texto ou insira um novo.',
    'Escreva uma ideia no bloco e salve a atividade.'
  ]),
  calendario:mission('Prazo','calendar','Defina uma data de entrega','/#agenda','Abrir calendário',[
    'No Calendário, escolha um dia para criar uma tarefa ou abra um registro existente.',
    'Salve o novo prazo. Alterar uma data anterior também conta.'
  ]),
  rede:mission('Conexão','nodes','Conecte dois blocos','/studio.html?space=brain','Abrir mapa',[
    'Em Blocos, use Inserir → Texto. Escreva uma ideia e feche o painel.',
    'Arraste a saída de um bloco até o outro. Toque em Salvar para registrar a conexão.'
  ],3),
  quadro:mission('Cartão','grid','Capture uma ideia no quadro','/#free','Abrir quadro',[
    'No Quadro livre, toque em + Cartão.',
    'Escreva uma ideia que queira desenvolver e salve o cartão.'
  ]),
  fontes:mission('Uma fonte','book','Importe um documento','/#sources','Abrir fontes',[
    'Em Fontes locais, selecione Importar arquivo.',
    'Escolha um PDF, DOCX ou TXT novo e aguarde a importação.'
  ],2),
  backup:mission('Cópia local','save','Exporte seu espaço','/#settings','Configurações',[
    'Em Conta e dados, encontre Backup completo.',
    'Toque em Exportar backup. Guarde o arquivo em um lugar seguro.'
  ],5),
  'conectar-ia':mission('Assistente','spark','Experimente o assistente','/#agent','Abrir assistente',[
    'Sem chave, abra Propostas e prepare uma sugestão de tarefa para revisar.',
    'Se preferir usar IA, conecte um provedor ou envie uma mensagem. O provedor recebe o conteúdo enviado.'
  ],4),
  'consultar-ia':mission('Fontes','book','Encontre um trecho','/#agent','Abrir assistente',[
    'Em Minhas fontes, procure uma palavra que apareça no seu material.',
    'Consulte até encontrar um trecho. Sem arquivos, importe um texto antes. Com IA conectada, os trechos são enviados ao provedor.'
  ],2),
  propostas:mission('Propostas','check','Revise uma proposta','/#agent','Abrir propostas',[
    'Em Propostas, prepare uma tarefa e confira o destino.',
    'Aprove se quiser aplicar a mudança ou recuse para manter o espaço como está. Ambas as decisões contam.'
  ],3)
};
