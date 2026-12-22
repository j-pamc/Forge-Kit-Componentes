/** TASK-064: Portuguese (pt-AO) descriptions for the component pages. */
export const componentDocsPt: Record<string, string> = {
  Accordion:
    'Revela uma pilha de painéis, um de cada vez ou vários ao mesmo tempo, com um botão dentro de um título.',
  Alert:
    'Mostra uma mensagem na página para informação, sucesso, aviso ou erro, com ação e fecho opcionais.',
  AppShell:
    'A moldura de página inteira com cabeçalho, barra lateral, conteúdo principal e rodapé, incluindo ligações para saltar.',
  Avatar:
    'Mostra a imagem de uma pessoa ou equipa, com as iniciais como alternativa e um ponto de estado opcional.',
  ConfirmProvider:
    'Fornece a função confirm(): um diálogo de alerta que resolve para verdadeiro ou falso.',
  DialogProvider:
    'Fornece useDialog(): abre diálogos a partir do código e espera pelo resultado.',
  FocusScope:
    'Mantém o Tab dentro de uma região e devolve o foco quando desaparece; o Dialog usa-o no seu próprio controlo de foco.',
  ForgeKCProvider:
    'Define modo, densidade, direção, idioma e textos para tudo o que estiver abaixo.',
  ThemeScript:
    'Um script no head que aplica o tema antes da primeira pintura.',
  ToastProvider: 'Fornece useToast() e desenha a região das notificações.',
  Badge: 'Uma etiqueta estática para um estado ou contagem, normalmente sobre outro elemento; não é um controlo.',
  Breadcrumb:
    'Mostra o caminho até à página atual e marca o último item com aria-current.',
  Button:
    'Executa uma ação, com variantes, tamanhos, ícones e um estado de carregamento que mantém o foco.',
  Card: 'Uma superfície com limite que agrupa cabeçalho, corpo e rodapé de conteúdo relacionado.',
  Carousel:
    'Move um conjunto de diapositivos com scroll-snap, botões, teclado e reprodução automática opcional.',
  Charts:
    'Desenha gráficos SVG acessíveis de barras, linhas, áreas, setores, anéis, dispersão e combinados sobre uma tabela de linhas, com modo compacto, tabela alternativa, estados de carregamento e erro e exportação CSV e SVG. Importe de @forgekc/react/charts.',
  Pipeline:
    'Etapas de uma construção ou fluxo da esquerda para a direita, com o estado de cada uma em texto. Importe de @forgekc/react/diagrams.',
  Checkbox:
    'Uma caixa de seleção nativa com etiqueta clicável e suporte a estado indeterminado. O modo de grupo coloca opções relacionadas num fieldset e devolve os valores escolhidos.',
  Chip: 'Uma etiqueta interativa que pode ser selecionada como filtro, removida ou clicada.',
  Code: 'Mostra código em linha ou um bloco completo com realce de linguagem, título de ficheiro, cópia, números de linha, linhas realçadas, quebra de linha, separadores e moldura opcional.',
  ColorPicker:
    'Escolhe uma cor com controlos por canal, campo hexadecimal e amostras predefinidas, e mostra o contraste com uma cor de referência.',
  Command:
    'Uma paleta orientada ao teclado que filtra ações agrupadas e executa a escolhida.',
  Container: 'Centra o conteúdo numa largura máxima com espaçamento de tokens.',
  DataTable:
    'Uma tabela semântica com ordenação, filtros, seleção, edição em linha, expansão e lista de cartões responsiva.',
  DatePicker:
    'Um campo de data ordenado pelo idioma, editável por teclado, com calendário numa popover.',
  Dialog:
    'Uma moldura modal nativa com tamanhos, devolução de foco, confirmação de estado por guardar e deslocamento interno. As posições laterais e o papel de alerta são modos do Dialog.',
  Divider: 'Separa conteúdo na horizontal ou na vertical, com etiqueta opcional.',
  Menu: 'Um botão de menu com ações, itens de caixa e rádio e um nível de submenus.',
  EmptyState:
    'Um bloco claro para ausência de dados, sem resultados, erros, offline ou conteúdo próprio, com ações.',
  ErrorBoundary:
    'Apanha erros lançados ao renderizar uma parte da página e mostra uma alternativa sem quebrar a página inteira.',
  FieldGroup: 'Um fieldset com legenda para controlos relacionados.',
  FileExplorer:
    'Explora pastas e ficheiros em dois painéis, com navegação por breadcrumb, renomeação em linha e eliminação confirmada.',
  FileUpload:
    'Um seletor de ficheiros com arrastar e largar que valida tipo, tamanho e quantidade no cliente e lista os ficheiros escolhidos.',
  Form: 'Trata a submissão sem recarregar, agrega erros, foca o primeiro problema e evita submissões duplicadas.',
  FormField:
    'Liga a etiqueta, a ajuda e o erro ao controlo com ids e ARIA gerados.',
  Gantt:
    'Uma linha temporal de projeto a funcionar: escalas de Dia, Semana, Mês, Trimestre e Ano, controlo de Hoje, barra de filtros, tabela fixa com divisor, progresso, dependências, marcos, tarefas atrasadas, calendário de dias úteis e caminho crítico. Importe de @forgekc/react/planning.',
  Grid: 'Uma grelha guiada pelo contentor cujos itens podem ocupar colunas diferentes em larguras diferentes.',
  GridItem: 'Um filho de Grid com ocupação de colunas responsiva.',
  Heading:
    'Um título semântico cujo tamanho visual é escolhido independentemente do nível.',
  Input:
    'Um campo de texto com etiqueta, ajuda, erro, limpeza, palavra-passe e validação assíncrona. Texto multilinha, máscaras e força da palavra-passe são modos do Input.',
  Kanban:
    'Um quadro de colunas (e faixas opcionais) cujos cartões se movem por ponteiro, menu ou teclado, com limites de trabalho em curso, movimentos otimistas e Desfazer. Importe de @forgekc/react/planning.',
  Kbd: 'Mostra uma tecla ou atalho com o modificador correto para a plataforma.',
  Label: 'Uma pequena etiqueta de texto para um controlo ou grupo.',
  Link: 'Uma ligação com estilo que pode renderizar a ligação do router da aplicação.',
  ListGroup:
    'Uma lista vertical de itens relacionados que podem ser selecionados, ligados ou mostrados como texto simples.',
  LiveRegion:
    'Anuncia alterações de forma educada ou assertiva sem mover o foco.',
  Menubar:
    'Uma barra de menus horizontal ao estilo de ambiente de trabalho cujos itens abrem menus descendentes.',
  Nav: 'Uma lista de ligações ou botões de navegação apresentada como lista, separadores ou pílulas.',
  Navbar:
    'A navegação superior com marca, um nível de divulgação, ações e gaveta móvel.',
  NotificationCenter:
    'Uma lista persistente de notificações com estado por ler, contagem e ação de marcar tudo como lido.',
  NumberInput:
    'Um campo numérico com botões de passo, passos por teclado e formatação segundo o idioma.',
  OTPInput:
    'Um campo de código de uso único com caixas de um caractere, colagem e avanço automático.',
  Pagination:
    'Controlos de página com limites, reticências, tamanho de página e anúncio em região viva.',
  Popover:
    'Um painel ancorado com conteúdo interativo, foco leve e devolução de foco.',
  Progress:
    'Uma barra ou círculo de progresso determinado ou indeterminado com valor acessível. O spinner é uma forma de Progress.',
  Rating:
    'Permite escolher ou mostrar uma classificação de uma a N estrelas com suporte de teclado.',
  Resizable:
    'Dois painéis com um separador redimensionável por teclado e ponteiro e persistência opcional.',
  RichTextEditor:
    'Envolve um editor de texto rico escolhido pela aplicação com etiqueta, ajuda, estado de erro, barra de ferramentas e saneamento seguro de HTML.',
  Scheduler:
    'Um calendário de eventos com vistas de dia, semana, mês e agenda, onde os eventos podem ser criados, movidos e redimensionados com teclado ou ponteiro.',
  Scrollspy:
    'Navegação “nesta página” (índice) que realça a secção visível.',
  Select:
    'Escolhe um ou vários valores de uma lista conhecida, com pesquisa por prefixo, grupos e controlo de limpeza.',
  SessionTimeout:
    'Avisa antes de uma sessão inativa expirar, com contagem decrescente e forma de continuar autenticado.',
  ShortcutPanel:
    'Lista os atalhos de teclado registados com pesquisa, grupos de âmbito e ação opcional de remapeamento.',
  Sidebar:
    'Navegação agrupada com estado da página atual, modo recolhido e gaveta móvel.',
  Skeleton:
    'Formas de espaço reservado para conteúdo em carregamento, escondidas da tecnologia de assistência.',
  SkipLink: 'O primeiro ponto de tabulação: salta para o marco principal.',
  Slider:
    'Escolhe um valor ou intervalo arrastando um cursor ou usando o teclado.',
  Spacer: 'Afasta conteúdo numa linha ou coluna flex.',
  Stack: 'Uma pilha flex vertical ou horizontal com espaçamento de tokens.',
  Stepper:
    'Mostra o progresso num processo ordenado como indicador de passos horizontal ou vertical.',
  Switch:
    'Um controlo imediato de ligar/desligar com etiqueta que descreve o efeito.',
  Tabs: 'Alterna entre painéis com foco móvel, setas e painéis lentos ou já montados.',
  TagsInput:
    'Transforma texto livre em etiquetas removíveis, como emails, palavras-chave ou rótulos; as sugestões são opcionais.',
  Text: 'Texto corrido com opções de tamanho, cor e truncamento.',
  TimePicker:
    'Um campo de hora composto por segmentos editáveis de hora, minuto e, opcionalmente, segundos e AM/PM.',
  Timeline:
    'Uma lista vertical de eventos por ordem temporal, com horas, descrições e tons.',
  Toast:
    'Feedback não bloqueante para sucesso, erro, aviso, informação e promessas, com pausa e acesso por F8.',
  Toolbar:
    'Agrupa controlos relacionados num único ponto de tabulação e move o foco entre eles com as setas.',
  Tooltip: 'Uma dica curta ao passar o rato e ao focar, que fica aberta enquanto o rato estiver sobre ela.',
  TransferList:
    'Duas listas com botões que movem itens entre o que está disponível e o que está escolhido.',
  Tree: 'Uma lista hierárquica cujos ramos abrem e fecham, com seleção e caixas de seleção opcionais.',
  VirtualList:
    'Uma lista longa que só renderiza as linhas visíveis, com altura de deslocamento correta e navegação por teclado.',
  VisuallyHidden:
    'Texto apenas para tecnologia de assistência, nunca display:none.',
  Portal:
    'Renderiza os filhos no body ou num diálogo aberto, de forma segura no servidor.',
  CookieBanner:
    'Pede consentimento por categoria de cookies, memoriza a resposta e nunca bloqueia a página.',
  FilterBar:
    'Filtros sempre visíveis acima de qualquer vista de dados: etiquetas por campo, filtros rápidos e contagem de resultados.',
  Flow:
    'Diagramas de processo: um fluxograma ou BPMN lido de um modelo ou XML, e um editor com a prop editable.',
  Hierarchy:
    'Uma árvore desenhada como organograma ou mapa mental, com ramos recolhíveis e navegação por teclado.',
  Image:
    'Uma imagem com proporção fixa, alternativa quando falha o carregamento e zoom opcional.',
  InplaceEdit:
    'Texto que se torna campo ao clicar, Enter ou F2, guarda com Enter (Ctrl+Enter em multilinha) ou ao perder foco, e cancela com Escape.',
  Radio:
    'Uma escolha entre um conjunto pequeno. Use o modo de grupo para um conjunto com etiqueta, ou um Radio isolado para uma disposição própria.',
  ScrollArea:
    'Uma região deslocável com tamanho máximo, sombras nas margens e acesso por teclado.',
  ThemeSwitcher:
    'Alterna entre tema claro, escuro ou sistema, além de contraste e densidade, e memoriza a escolha.'
};
