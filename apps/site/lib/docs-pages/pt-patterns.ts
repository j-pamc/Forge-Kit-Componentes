import type { DocsPageDef } from '../docs';

/** TASK-064: Portuguese bodies for Layout, Content, Forms and Customize guides. */
export const ptPatterns: DocsPageDef[] = [
  {
    slug: 'layout-breakpoints',
    title: 'Pontos de quebra',
    intro:
      'A ForgeKC usa content queries quando o layout depende do espaço disponível e breakpoints de viewport apenas para a página. Esta página explica os valores e a diferença entre os dois.',
    sections: [
      {
        id: 'values',
        title: 'Valores',
        body: 'Os breakpoints de contentor são 30rem, 48rem e 64rem. O Grid expõe spanSm, spanMd e spanLg para esses limites. Os breakpoints de página servem a navegação global e não devem ser usados para decidir o layout de um cartão.'
      },
      {
        id: 'container',
        title: 'Contentor',
        body: 'Um Grid cria o contexto de content query para os seus itens. O mesmo Grid responde corretamente dentro de uma barra lateral estreita ou de um painel largo, sem depender da largura do viewport.'
      },
      {
        id: 'responsive',
        title: 'Responsivo',
        body: 'Use Stack para uma dimensão e Grid para duas. Os spans são clamped a pelo menos uma coluna, por isso um cálculo inválido não colapsa o item. A densidade e o tamanho do alvo adaptam-se ao ponteiro. Quando o layout muda, a ordem de leitura e de foco mantém-se igual à ordem visual.'
      }
    ]
  },
  {
    slug: 'layout-grid',
    title: 'Grelha e espaçamento',
    intro:
      'O layout usa tokens de espaço e um Grid de 12 colunas por defeito. Esta página mostra como compor páginas sem valores mágicos.',
    sections: [
      {
        id: 'grid',
        title: 'Grid',
        body: 'O Grid recebe columns e gap. Cada GridItem recebe span e, opcionalmente, spanSm, spanMd e spanLg. O gap usa a escala none, xs, sm, md, lg e xl, a mesma de Stack e Container.'
      },
      {
        id: 'stack',
        title: 'Stack',
        body: 'O Stack é o equivalente unidimensional: direção row ou column, o mesmo gap, align e justify. Use wrap para permitir que uma linha quebre em vez de transbordar. O elemento pode ser mudado com as para manter a semântica.'
      },
      {
        id: 'container',
        title: 'Container',
        body: 'O Container centra o conteúdo e aplica padding. Os tamanhos vão de 40rem a 80rem e full remove o limite. Coloque um Stack ou Grid dentro do Container para organizar o conteúdo.'
      },
      {
        id: 'spacing',
        title: 'Espaçamento',
        body: 'Nunca use valores literais para espaçamento. Prefira o gap do layout; use Spacer apenas quando o espaço é excecional. Os tokens mantêm o ritmo entre páginas, cartões e formulários.'
      }
    ]
  },
  {
    slug: 'z-index-layers',
    title: 'Camadas z-index',
    intro:
      'A biblioteca evita z-index arbitrários. Esta página explica as camadas, a ordem dos overlays e a razão para usar a top layer nativa.',
    sections: [
      {
        id: 'scale',
        title: 'Escala',
        body: 'As camadas vão de base a toast, passando por sticky, dropdown, overlay e modal. Os valores vivem nos tokens e não devem ser copiados para o CSS da aplicação. Uma camada nova exige uma revisão da escala.'
      },
      {
        id: 'dialogs',
        title: 'Diálogos',
        body: 'Um dialog aberto com showModal entra na top layer do browser. O conteúdo por cima de um diálogo é portaled para dentro dele, não para o body, para não ficar inerte. O layer stack fecha apenas a camada superior.'
      },
      {
        id: 'popovers',
        title: 'Popovers',
        body: 'Popovers, menus e tooltips usam o Positioner e registam-se no layer stack. Escape fecha o topo e um clique fora fecha apenas a camada que o recebe. O foco volta ao trigger quando a camada desaparece. Uma camada nova deve usar os tokens existentes em vez de inventar um z-index local. A ordem tem de ser estável em todos os temas.'
      }
    ]
  },
  {
    slug: 'customize-theme',
    title: 'Personalizar o tema',
    intro:
      'O tema é construído com tokens e o modo é aplicado antes da primeira pintura. Esta página mostra como criar uma marca sem duplicar o CSS dos componentes.',
    sections: [
      {
        id: 'tokens',
        title: 'Tokens',
        body: 'Redefina os tokens num seletor de tema, por exemplo :root[data-theme="brand"]. As cores semânticas, os espaços e os raios propagam-se a todos os componentes. Evite substituir regras internas dos componentes quando basta mudar o token.'
      },
      {
        id: 'modes',
        title: 'Modos',
        body: 'O modo claro, escuro e de alto contraste partilham a mesma estrutura. O ThemeScript lê o cookie e aplica data-mode antes do primeiro paint; o provider mantém o modo durante a sessão. O modo sistema segue a preferência do sistema operativo.'
      },
      {
        id: 'density',
        title: 'Densidade',
        body: 'A densidade compacta reduz alturas e espaçamentos sem mudar a semântica. É aplicada por data-density e pode ser combinada com o modo. Os alvos continuam a cumprir o mínimo de 24 px e 44 px em ponteiros grossos. A densidade não altera os tamanhos tipográficos nem a ordem dos conteúdos.'
      }
    ]
  },
  {
    slug: 'typography',
    title: 'Tipografia',
    intro:
      'A escala tipográfica separa o nível semântico do tamanho visual. Esta página lista os tokens, os pesos e as regras de composição.',
    sections: [
      {
        id: 'scale',
        title: 'Escala',
        body: 'A escala vai de xs a 4xl e é usada por Text e Heading. O Heading escolhe h1 a h6 pelo nível e o tamanho visual com size. Nunca escolha o nível pela aparência nem salte níveis no documento.'
      },
      {
        id: 'weights',
        title: 'Pesos',
        body: 'Os pesos vão de regular a bold e vivem em tokens. Use o peso para hierarquia, não para compensar um tamanho errado. O texto corrido usa o peso regular e as etiquetas usam medium.'
      },
      {
        id: 'truncation',
        title: 'Truncagem',
        body: 'O Text pode truncar com uma linha ou com um número de linhas. O título completo deve continuar disponível para tecnologia de assistência. Em contentores estreitos, prefira quebrar a linha a esconder informação essencial. O tamanho visual pode ser maior ou menor do que o nível, mas os dois continuam independentes. Uma página deve ter um só h1 e a hierarquia não deve saltar níveis.'
      }
    ]
  },
  {
    slug: 'customize-components',
    title: 'Personalizar componentes',
    intro:
      'Cada componente expõe superfícies de personalização estáveis: className, classNames, styles, unstyled, slots e tokens. Esta página explica a ordem e quando usar cada uma.',
    sections: [
      {
        id: 'classnames',
        title: 'className e classNames',
        body: 'className aplica-se ao elemento raiz. classNames permite escolher uma parte, como classNames.title. Os nomes das partes estão na API de cada componente e não mudam sem uma alteração de contrato.'
      },
      {
        id: 'styles',
        title: 'styles',
        body: 'styles aceita um objeto por parte e aplica estilos inline. É útil para uma exceção local; para um tema, prefira tokens. O estilo inline vence o CSS do componente e pode quebrar estados se for usado sem cuidado.'
      },
      {
        id: 'unstyled',
        title: 'unstyled',
        body: 'unstyled remove as classes visuais mas mantém os atributos de estado e a acessibilidade. Use-o quando a aplicação traz o seu próprio CSS. As partes continuam a existir e os roles não são removidos.'
      },
      {
        id: 'slots',
        title: 'Slots',
        body: 'Os slots substituem uma parte por conteúdo próprio, por exemplo o ícone de um botão ou o conteúdo de um cartão. O componente continua a gerir foco, teclado e ARIA. Prefira slots a recriar o componente.'
      }
    ]
  },
  {
    slug: 'forms-overview',
    title: 'Visão geral dos formulários',
    intro:
      'Os formulários combinam Form, FormField e os controlos. Esta página explica a divisão de responsabilidades e o caminho de um valor desde o input até à submissão.',
    sections: [
      {
        id: 'pieces',
        title: 'Peças',
        body: 'Form trata da submissão, dos erros agregados e do foco no primeiro problema. FormField liga a etiqueta, a ajuda e o erro ao controlo. Os controlos guardam o valor e chamam onChange com o valor, nunca com o evento.'
      },
      {
        id: 'labels',
        title: 'Etiquetas e erros',
        body: 'label nomeia o campo, hint ajuda e error é o único canal de erro. Uma string error é também a mensagem visível. O FormField gera ids e aria-describedby para que a ligação funcione sem ids manuais.'
      },
      {
        id: 'submit',
        title: 'Submissão',
        body: 'O Form evita recarregar a página, agrega os erros de validação e foca o primeiro campo inválido. A validação assíncrona é suportada e um segundo submit no mesmo tick é ignorado. O estado dirty permite confirmar antes de sair. O resumo de erros é anunciado e cada campo continua a apontar para a sua própria mensagem.'
      }
    ]
  },
  {
    slug: 'providers',
    title: 'Providers',
    intro:
      'A aplicação envolve a árvore com um pequeno conjunto de providers. Esta página explica a ordem, o que cada um fornece e o que acontece quando falta.',
    sections: [
      {
        id: 'theme',
        title: 'Tema',
        body: 'O ForgeKCProvider fornece o modo, os textos, o idioma, os ícones e os defaults. É o provider exterior e deve envolver todos os outros. Sem ele, os componentes usam os valores por defeito e não têm acesso aos textos da aplicação.'
      },
      {
        id: 'feedback',
        title: 'Feedback',
        body: 'O ToastProvider desenha a região das notificações e o DialogProvider hospeda os diálogos imperativos. O ConfirmProvider fornece o confirm() assíncrono. Todos ficam dentro do provider de tema e podem coexistir sem duplicar regiões.'
      },
      {
        id: 'hooks',
        title: 'Hooks',
        body: 'Os hooks useToast, useConfirm e useDialog falham de forma explícita em desenvolvimento quando o provider não existe. Em produção, a chamada é inofensiva e não bloqueia a aplicação. Coloque os providers uma vez perto da raiz. Os componentes que não precisam de notificações continuam a funcionar sem o ToastProvider, mas os hooks correspondentes avisam em desenvolvimento.'
      }
    ]
  },
  {
    slug: 'forms',
    title: 'Formulários',
    intro:
      'Esta página mostra um formulário completo com validação, erros por campo, resumo de erros e submissão assíncrona, usando apenas os componentes da biblioteca.',
    sections: [
      {
        id: 'structure',
        title: 'Estrutura',
        body: 'Um Form contém FormField para cada controlo e um botão de submissão. O FormField recebe label, hint, error e required e liga esses textos ao controlo. O controlo recebe o valor e o onChange.'
      },
      {
        id: 'validation',
        title: 'Validação',
        body: 'A validação pode ser síncrona ou assíncrona. Os erros são agregados e o primeiro campo inválido recebe o foco. Uma string error mostra a mensagem e marca o campo inválido; um booleano apenas marca o estado.'
      },
      {
        id: 'async',
        title: 'Submissão assíncrona',
        body: 'O onSubmit pode devolver uma promessa. Enquanto a promessa não resolve, o botão fica em loading e um segundo submit é ignorado. O resultado pode ser anunciado com LiveRegion ou Toast.'
      },
      {
        id: 'reset',
        title: 'Reinício',
        body: 'O reset repõe os valores iniciais e limpa os erros. O Form não escreve no estado do servidor; a aplicação decide o que fazer com o resultado. O botão de reset deve ser explícito para não perder dados por engano.'
      }
    ]
  },
  {
    slug: 'layout',
    title: 'Layout',
    intro:
      'As páginas usam Container, Stack e Grid para compor conteúdo. Esta página reúne as regras de espaçamento, alinhamento e resposta ao contentor.',
    sections: [
      {
        id: 'page',
        title: 'Página',
        body: 'Um Container define a largura máxima e o padding. Dentro dele, um Stack organiza as secções na vertical. Um Grid divide uma secção em colunas. Evite margens manuais entre secções; use o gap do Stack.'
      },
      {
        id: 'responsive',
        title: 'Resposta',
        body: 'O Grid responde à largura do contentor. Os spans sm, md e lg permitem mudar a composição sem media queries. Em 320 px, os itens passam a uma coluna e os alvos mantêm o tamanho mínimo.'
      },
      {
        id: 'alignment',
        title: 'Alinhamento',
        body: 'Use align e justify no Stack para alinhar no eixo cruzado e principal. Evite posicionamento absoluto para layout; reserve-o para decoração. As propriedades lógicas mantêm o comportamento em RTL. Em 320 px, o conteúdo continua legível e nenhum controlo fica fora do ecrã. O padding do Container acompanha o tamanho do ecrã sem valores mágicos. O espaçamento vertical vem sempre do mesmo token.'
      }
    ]
  },
  {
    slug: 'shortcuts',
    title: 'Atalhos de teclado',
    intro:
      'Os atalhos são registados por âmbito e resolvidos por plataforma. Esta página explica o motor, os conflitos e a forma de mostrar os atalhos ao utilizador.',
    sections: [
      {
        id: 'engine',
        title: 'Motor',
        body: 'O createShortcutEngine registra atalhos com id, keys, scope e run. O motor normaliza Mod para Command no macOS e Ctrl nas outras plataformas. Os atalhos de um âmbito só disparam quando esse âmbito está ativo.'
      },
      {
        id: 'conflicts',
        title: 'Conflitos',
        body: 'Um atalho duplicado no mesmo âmbito é reportado em desenvolvimento. Os componentes usam âmbitos para não colidir com os atalhos da aplicação. O evento é cancelado apenas quando o atalho é executado.'
      },
      {
        id: 'display',
        title: 'Apresentação',
        body: 'O Kbd mostra a combinação com o modificador correto. O ShortcutPanel lista os atalhos registados com pesquisa e grupos. Use o mesmo registo para a ajuda e para a execução, para que a documentação não fique desatualizada. Um atalho sem ação visível deve ser removido do registo e do painel. O motor não captura teclas fora do âmbito ativo, por isso os atalhos da aplicação continuam a funcionar.'
      }
    ]
  },
  {
    slug: 'forms-validation',
    title: 'Validação de formulários',
    intro:
      'A validação vive no Form e nos controlos, sem uma biblioteca externa. Esta página explica os canais de erro, a ordem de validação e os casos de IME.',
    sections: [
      {
        id: 'channels',
        title: 'Canais',
        body: 'O Form agrega os erros por nome de campo. O FormField lê o erro do contexto e o controlo recebe aria-invalid e aria-describedby. O erro estático e o erro do Form usam o mesmo campo error.'
      },
      {
        id: 'order',
        title: 'Ordem',
        body: 'A validação corre no submit e, quando configurada, ao sair do campo. O primeiro erro recebe o foco e o resumo é anunciado. A validação assíncrona é cancelada quando o valor muda entretanto.'
      },
      {
        id: 'ime',
        title: 'IME',
        body: 'Os campos que reagem a Enter, Escape ou setas ignoram o evento enquanto um método de entrada está a compor. O helper isComposing verifica nativeEvent.isComposing e keyCode 229. Assim, confirmar um candidato japonês, chinês ou coreano não escolhe uma opção.'
      },
      {
        id: 'dirty',
        title: 'Estado dirty',
        body: 'O Form marca o estado dirty quando um campo muda e usa-o para confirmar a saída. O estado só é definido, nunca limpo automaticamente; a aplicação deve reiniciar o formulário quando guarda os dados.'
      }
    ]
  }
];
