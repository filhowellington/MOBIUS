# MOBIUS 1.9.2

## Apresentação e acesso

A abertura segue [Liquid Glass UI](https://liquidglass.onemorethink.dev/). O controle central abre o cadastro por arraste, clique ou teclado. O Mobi e a fita ficam na tela de acesso. Os componentes usam o motor WebGL2 original, convertido de TypeScript para JavaScript, e controles do MOBIUS adaptados para os eventos e formulários existentes.

A página Explorar reúne atalhos para as ferramentas do espaço. A tela de acesso usa um retrato dedicado do Mobi com o símbolo em SVG.

## Área de trabalho

A [referência 04](https://dribbble.com/shots/27707870-AI-Creator-Second-Brain-2-0) orienta as abas da Central e dos projetos. A [referência 05, Taitor](https://dribbble.com/shots/27073317-Learning-Web-App-Design-Taitor), orienta o quadro com assistente integrado. Os controles de Projetos filtram por etapa sem editar registros. As telas de configuração, estudo, biblioteca, agenda e assistente usam a mesma hierarquia de títulos. As cinco ações da barra flutuante continuam disponíveis.

## Componentes

Na versão 1.9.2, a seleção das abas acompanha o arraste, o clique e as setas do teclado. Em links, as setas movem o foco e Enter abre o destino. Na apresentação, um arraste curto retorna ao início e um arraste completo abre o cadastro. A troca de tema usa o efeito Sweep nos navegadores compatíveis, exceto na tela de acesso. Com movimento reduzido, os controles continuam disponíveis sem as animações de lente.

O código de [Command Palette](https://21st.dev/@vovalopuh13/components/command-palette) e [Calendar](https://21st.dev/@originui/components/calendar) foi consultado na primeira integração e reaproveitado nesta revisão. A busca usa destaque azul, prévia com inclinação, teclas de navegação e agrupamento. O filtro de datas abre junto ao botão, com intervalo contínuo, navegação por teclado e indicador do dia atual. Os atalhos, a limpeza e a confirmação continuam disponíveis.

A implementação usa módulos nativos para funcionar localmente, sem carregamento de React ou Tailwind. Os padrões de botão, comando e popover foram conferidos no shadcn/ui. A análise foi feita com o código-fonte do projeto e as referências visuais. Os testes usam contas e banco de dados temporários, sem as chaves do usuário.
