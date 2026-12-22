import type { DocsPageDef } from '../docs';

/** TASK-064: Portuguese bodies for the framework guides and project pages. */
export const ptGuides: DocsPageDef[] = [
  {
    slug: 'guide-nextjs',
    title: 'Guia Next.js',
    intro:
      'A aplicação apps/demo-next usa o App Router do Next com React e os pacotes do workspace. Esta página explica a fronteira entre servidor e cliente, o provider e a forma de evitar erros de hidratação.',
    sections: [
      {
        id: 'server-client',
        title: 'Servidor e cliente',
        body: 'O layout raiz é um componente de servidor. A interação vive nos componentes cliente que ele renderiza. Os componentes da ForgeKC que usam estado, efeitos ou APIs do browser têm a diretiva use client; os que só desenham markup podem ficar no servidor.'
      },
      {
        id: 'provider',
        title: 'Provider',
        body: 'O ForgeKCProvider é cliente. Coloque-o no layout ou num componente cliente que envolva a aplicação. Os providers de Toast, Dialog e Confirm ficam dentro dele. O tema é aplicado antes da hidratação pelo ThemeScript, evitando o flash de tema errado.'
      },
      {
        id: 'css',
        title: 'CSS',
        body: 'Importe @forgekc/styles uma vez no layout raiz. Para reduzir o CSS, importe base.css e as entradas dos componentes usados. O Next trata os ficheiros como CSS global e o bundle em camadas mantém a ordem previsível.'
      },
      {
        id: 'hydration',
        title: 'Hidratação',
        body: 'Não leia localStorage nem matchMedia durante o render. Use efeitos para ler preferências e deixe o primeiro render igual ao servidor. O Portal e os overlays já seguem esta regra, por isso não precisam de suppressHydrationWarning.'
      }
    ]
  },
  {
    slug: 'guide-vite',
    title: 'Guia Vite',
    intro:
      'Uma aplicação Vite importa o CSS uma vez no ponto de entrada e envolve a árvore no ForgeKCProvider. Esta página cobre a instalação, o CSS e a ordem dos providers.',
    sections: [
      {
        id: 'setup',
        title: 'Configuração',
        body: 'Instale os pacotes do workspace, importe @forgekc/styles no main.tsx antes do CSS da aplicação e renderize o App dentro do StrictMode. O Vite resolve os pacotes publicados e o TypeScript lê os tipos de dist.'
      },
      {
        id: 'css',
        title: 'CSS',
        body: 'O import do bundle deve acontecer no ponto de entrada, não numa rota lazy, para evitar um flash de conteúdo sem estilo. Se a aplicação precisa de menos CSS, importe base.css e os componentes individualmente. A ordem das camadas já está definida no próprio bundle.'
      },
      {
        id: 'providers',
        title: 'Providers',
        body: 'Envolva a aplicação com ForgeKCProvider, ToastProvider, DialogProvider e ConfirmProvider. A ordem exterior é o tema; os restantes providers podem ficar dentro. Um provider duplicado não é necessário e pode criar duas regiões de notificações. O mesmo provider serve as rotas e os componentes montados em portais.'
      }
    ]
  },
  {
    slug: 'guide-webpack',
    title: 'Guia Webpack',
    intro:
      'O Webpack precisa de css-loader e style-loader ou mini-css-extract-plugin para o bundle da ForgeKC. Esta página descreve a configuração mínima que foi verificada.',
    sections: [
      {
        id: 'loaders',
        title: 'Loaders',
        body: 'Use css-loader para resolver o import e style-loader em desenvolvimento ou mini-css-extract-plugin em produção. O bundle da ForgeKC é CSS normal com camadas, por isso não precisa de um loader específico nem de Sass.'
      },
      {
        id: 'jsx',
        title: 'JSX',
        body: 'Ative o runtime automático do JSX no preset do React. Sem isso, o código importa jsxDEV, que o runtime de produção não exporta. O build de produção deve usar development: false.'
      },
      {
        id: 'css',
        title: 'CSS',
        body: 'Importe @forgekc/styles no ficheiro de entrada, antes do CSS da aplicação. Para carregar apenas o necessário, importe base.css e as entradas dos componentes; o manifest.json indica as dependências de cada entrada. O mini-css-extract-plugin produz um ficheiro separado e evita o custo do style-loader em produção, mas mantém a ordem das camadas. Em desenvolvimento, o style-loader é mais rápido e reflete as alterações sem recarregar a página.'
      }
    ]
  },
  {
    slug: 'migration',
    title: 'Migração',
    intro:
      'Esta página reúne as alterações de API que exigem uma ação na aplicação. As remoções aconteceram antes da primeira publicação, por isso não existe período de compatibilidade com os nomes antigos.',
    sections: [
      {
        id: 'collections',
        title: 'Coleções',
        body: 'Tree, Scheduler, Gantt e Kanban usam items. Os nomes nodes, events, tasks e cards foram removidos. O Menubar também usa items em vez de menus. Um codemod simples substitui a prop em cada chamada.'
      },
      {
        id: 'errors',
        title: 'Erros de formulário',
        body: 'error é o único canal: um booleano marca o campo inválido e uma string é a mensagem. errorMessage foi removido de todos os campos, incluindo Select e os inputs de base. Substitua errorMessage="texto" por error="texto".'
      },
      {
        id: 'select',
        title: 'Select',
        body: 'max passou a maxSelections e emptyMessage passou a emptyText. As duas props antigas foram removidas. A API gerada no site lista os nomes atuais e os exemplos usam apenas a forma canónica.'
      },
      {
        id: 'hierarchy',
        title: 'Hierarchy',
        body: 'Hierarchy é view-only. onChange e defaultValue foram removidos e value é obrigatório. Para mostrar outra árvore, passe um novo value; para reagir à seleção, use onSelect.'
      },
      {
        id: 'tones',
        title: 'Tons',
        body: 'Alert usa danger em vez de error e Dialog usa neutral em vez de default. Os valores antigos foram removidos. O tom é semântico e o variant continua a descrever a forma visual.'
      }
    ]
  },
  {
    slug: 'changelog',
    title: 'Registo de alterações',
    intro:
      'O registo resume as decisões que mudaram o comportamento ou a API. As entradas mais recentes removem os aliases antes da primeira publicação.',
    sections: [
      {
        id: '2026-12',
        title: 'Dezembro de 2026',
        body: 'Remoção dos aliases depreciados: errorMessage, nodes, events, tasks, cards, menus, Select.max, Select.emptyMessage, Hierarchy.onChange e Hierarchy.defaultValue. Alert e Dialog passaram a usar apenas danger e neutral. A API do site é gerada a partir do TypeScript e o gate de convenções acompanha os nomes canónicos.'
      },
      {
        id: '2026-11',
        title: 'Novembro de 2026',
        body: 'Auditoria de qualidade: correção de densidade, alvos de 44 px em ponteiros grossos, foco visível em forced-colors, bloqueio de scroll em diálogos modais, virtualização do DataTable, proteção contra duplo submit e tratamento de IME. Foram adicionados fullWidth, virtual, DialogProvider, FocusScope e os pacotes pt-AO, fr e es.'
      },
      {
        id: 'foundations',
        title: 'Fundações',
        body: 'Os primeiros dias estabeleceram os tokens DTCG, o CSS em camadas, o provider, o script de tema, o Button e o Input, além da configuração de Playwright, axe e Storybook. As decisões continuam registadas nas especificações e nos changesets.'
      }
    ]
  },
  {
    slug: 'helpers',
    title: 'Auxiliares',
    intro:
      'Os auxiliares são funções pequenas e sem estado usadas pelos componentes e disponíveis para a aplicação. Esta página lista os grupos e o ponto de importação.',
    sections: [
      {
        id: 'dates',
        title: 'Datas',
        body: 'O núcleo inclui um calendário gregoriano com funções para somar dias, comparar datas ISO, obter o início da semana e formatar segundo o idioma. As funções não dependem do fuso horário e trabalham com datas civis.'
      },
      {
        id: 'shortcuts',
        title: 'Atalhos',
        body: 'O createShortcutEngine registra atalhos por âmbito, resolve a plataforma e evita conflitos. O motor é independente de React e pode ser usado numa aplicação que não use os componentes.'
      },
      {
        id: 'format',
        title: 'Formatação',
        body: 'Os auxiliares de formatação cobrem iniciais, percentagens, números e listas segundo o idioma. Os componentes usam as mesmas funções para manter o texto consistente entre a interface e a documentação.'
      },
      {
        id: 'validation',
        title: 'Validação',
        body: 'O parse e a validação de JSON, BPMN e modelos de fluxo vivem em Flowchart e são exportados pelo entry de diagramas. Os erros são objetos com código, nó e mensagem, prontos para a interface.'
      }
    ]
  },
  {
    slug: 'contribute',
    title: 'Contribuir',
    intro:
      'A ForgeKC é escrita de raiz e a proveniência do código faz parte do produto. O texto completo está em CONTRIBUTING.md; esta página é a versão curta.',
    sections: [
      {
        id: 'license',
        title: 'Licença e assinatura',
        body: 'O projeto usa a licença MIT. As contribuições usam o Developer Certificate of Origin: não há CLA e cada commit leva uma linha Signed-off-by, adicionada com git commit -s. Um pull request sem essa linha falha na CI.'
      },
      {
        id: 'clean-room',
        title: 'Regras clean-room',
        body: 'Leia legal/clean-room.md antes de escrever código. Nunca copie, cole ou parafraseie código, CSS ou testes de outros design systems. A especificação vem antes do código e é escrita a partir de fontes públicas como W3C APG, WCAG, WHATWG e MDN.'
      },
      {
        id: 'checklist',
        title: 'Checklist do pull request',
        body: 'Antes de pedir revisão, confirme que a especificação foi criada ou aprovada, que o bloco de proveniência está completo, que o typecheck e os testes passam e que os orçamentos de tamanho continuam verdes.',
        bullets: [
          'Signed-off-by presente.',
          'Um componente ou uma primitiva por pull request.',
          'Sem dependência de runtime nova.',
          'Testes de unidade, teclado, ARIA com axe e os casos end-to-end partilhados.',
          'Sem strings soltas; apenas tokens e propriedades lógicas.'
        ]
      },
      {
        id: 'tests-and-review',
        title: 'Testes e revisão',
        body: 'Uma alteração de comportamento começa com um teste que falha e termina com um teste que passa; uma alteração visual inclui a verificação de contraste, foco e tamanho do alvo. A revisão lê primeiro a especificação e depois o código, e rejeita uma alteração que mude o comportamento sem atualizar a especificação.'
      },
      {
        id: 'where',
        title: 'Onde está cada coisa',
        body: 'A introdução explica os pacotes, a abordagem explica os princípios, personalizar componentes lista as formas de mudar um componente, as variáveis CSS explicam a gramática dos tokens e os guias cobrem cada framework.'
      }
    ]
  }
];
