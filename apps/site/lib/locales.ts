/**
 * Site locales and copy.
 *
 * English is the source language and lives at the root; pt-AO gets
 * the same structure under /<locale>. The chrome and the landing are
 * translated here; the technical docs body stays English until the docs
 * pipeline (T10.x/T17.3) generates it.
 */

import stats from './stats.generated.json';

export const locales = ['en', 'pt-AO'] as const;
export type Locale = (typeof locales)[number];

/** Locales that live under a path prefix (English stays at the root). */
export const localizedLocales = ['pt-AO'] as const;

export const localeLabels: Record<Locale, string> = {
  en: 'English',
  'pt-AO': 'Português (Angola)'
};

export const defaultLocale: Locale = 'en';

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/** '' for English, '/pt-AO' otherwise. */
export function basePath(locale: Locale): string {
  return locale === 'en' ? '' : `/${locale}`;
}

/** Removes a known locale prefix from a pathname ('/pt-AO/docs' -> '/docs'). */
export function stripLocale(pathname: string): string {
  const match = /^\/(pt-AO)(?=\/|$)/.exec(pathname);
  if (!match) return pathname || '/';
  const rest = pathname.slice(match[0].length);
  return rest === '' ? '/' : rest;
}

/** Same page in another locale ('/pt-AO/docs' + 'en' -> '/docs'). */
export function localePath(locale: Locale, pathname: string): string {
  const rest = stripLocale(pathname);
  return `${basePath(locale)}${rest === '/' ? '' : rest}` || '/';
}

/** hreflang alternates for a logical path ('' for the landing, '/docs'...). */
export function languageAlternates(path = ''): Record<Locale, string> {
  return {
    en: path || '/',
    'pt-AO': `/pt-AO${path}`
  };
}

export interface LandingStep {
  title: string;
  body: string;
  code: string;
}

export interface LandingFeature {
  title: string;
  body: string;
}

export interface FrameworkCard {
  name: string;
  status: 'stable' | 'planned';
  body: string;
}

export interface QualityItem {
  value: string;
  label: string;
}

export interface LandingPrinciple {
  title: string;
  body: string;
}

export interface DocCard {
  title: string;
  body: string;
}

export interface SiteTexts {
  skip: string;
  brandHome: string;
  nav: { label: string; footerLabel: string; home: string; docs: string; components: string };
  language: string;
  theme: { label: string; light: string; dark: string };
  status: { label: string; react: string; angular: string; blazor: string };
  controls: {
    version: string;
    versionLatest: string;
    versionNone: string;
    system: string;
    stable: string;
    building: string;
    noticeAngular: string;
    noticeBlazor: string;
    noticeLink: string;
  };
  landing: {
    eyebrow: string;
    title: string;
    message: string;
    primaryCta: string;
    secondaryCta: string;
    strip: { count: string; items: LandingPrinciple[] };
    panelTitle: string;
    panelBody: string;
    quickstart: { kicker: string; title: string; intro: string; steps: LandingStep[] };
    featuresTitle: string;
    featuresIntro: string;
    features: LandingFeature[];
    frameworksTitle: string;
    frameworksIntro: string;
    frameworks: FrameworkCard[];
    qualityTitle: string;
    qualityIntro: string;
    quality: QualityItem[];
    note: string;
    ctaTitle: string;
    ctaBody: string;
    ctaPrimary: string;
    ctaSecondary: string;
    demo: {
      live: string;
      project: string;
      workspace: string;
      sprint: string;
      task: string;
      owner: string;
      points: string;
      status: string;
      all: string;
      todo: string;
      inProgress: string;
      done: string;
      velocity: string;
      save: string;
      saved: string;
      tasks: string[];
      chartTitle: string;
      flow: { request: string; build: string; review: string; ship: string; selected: string };
      editor: { label: string; initialHtml: string };
    };
    showcase: {
      kicker: string;
      title: string;
      intro: string;
      link: string;
      tabs: Array<{ label: string; benefit: string; hint: string }>;
    };
    principles: {
      kicker: string;
      title: string;
      intro: string;
      items: LandingPrinciple[];
    };
  };
  docs: {
    title: string;
    intro: string;
    startTitle: string;
    startIntro: string;
    startSteps: LandingStep[];
    foundationsTitle: string;
    foundationsIntro: string;
    foundations: DocCard[];
    componentsTitle: string;
    componentsIntro: string;
    guidesTitle: string;
    guidesIntro: string;
    guides: DocCard[];
    cliTitle: string;
    cliIntro: string;
    cliCode: string;
    architectureTitle: string;
    architectureIntro: string;
    architecture: DocCard[];
    statusTitle: string;
    statusIntro: string;
    note: string;
    back: string;
  };
  footer: string;
}

const quickstartCode = [
  '# Not on npm yet (release pending): run the monorepo with pnpm install && pnpm dev\npnpm add @forgekc/react @forgekc/styles @forgekc/core',
  "import '@forgekc/styles';",
  '<ForgeKCProvider>\n  <App />\n</ForgeKCProvider>'
];

/** Landing-only quickstart: the third step uses a component, not another provider snippet. */
const landingCode = [
  '# Not on npm yet: run the monorepo with pnpm install && pnpm dev\npnpm add @forgekc/react @forgekc/styles @forgekc/core',
  "import '@forgekc/styles';\n\nimport { ForgeKCProvider } from '@forgekc/react';\n\nexport function Root({ children }) {\n  return <ForgeKCProvider>{children}</ForgeKCProvider>;\n}",
  "import { Button } from '@forgekc/react';\n\nexport function SaveBar({ onSave }) {\n  return <Button onClick={onSave}>Save project</Button>;\n}"
];

const cliCode = 'npx @forgekc/cli add screen login\nnpx @forgekc/cli add project admin my-admin';

export const texts: Record<Locale, SiteTexts> = {
  en: {
    skip: 'Skip to content',
    brandHome: 'ForgeKC home',
    nav: { label: 'Main', footerLabel: 'Footer', home: 'Home', docs: 'Documentation', components: 'Components' },
    language: 'Language',
    theme: { label: 'Theme', light: 'Light mode', dark: 'Dark mode' },
    status: {
      label: 'Project status',
      react: 'React: stable',
      angular: 'Angular: planned',
      blazor: 'Blazor: planned'
    },
    controls: {
      version: 'Version',
      versionLatest: 'latest (in development)',
      versionNone: 'No stable release yet',
      system: 'System',
      stable: 'stable',
      building: 'under construction',
      noticeAngular: 'Angular is under construction. Every example on this site is React; the same components arrive for Angular later.',
      noticeBlazor: 'Blazor is under construction. Every example on this site is React; the same components arrive for Blazor later.',
      noticeLink: 'Project status'
    },
    landing: {
      eyebrow: 'Forja · React today, Angular and Blazor next',
      title: 'ForgeKC is an accessible React design system for building internal apps.',
      message:
        'Real components, themeable tokens and layout primitives — written from scratch, with zero runtime dependencies.',
      primaryCta: 'Get started',
      secondaryCta: 'Browse components',
      strip: {
        count: 'components, one import',
        items: [
          { title: 'Less code', body: 'A table with sorting, filters and paging is one component, not a project.' },
          { title: 'One line per feature', body: 'Turn on selection, export or editing with a single prop.' },
          { title: 'Easy to use', body: 'Typed props, sensible defaults and accessibility out of the box.' }
        ]
      },
      panelTitle: 'Live from the design system',
      panelBody: 'Real components, real tokens and real theme switching.',
      quickstart: {
        kicker: '03 / Quick start',
        title: 'Start in 3 steps',
        intro:
          'From an empty app to a working screen. This is the same code the components on this page use.',
        steps: [
          {
            title: 'Install the packages',
            body: 'Components, styles and the shared core. Run the monorepo until the npm release lands.',
            code: landingCode[0]!
          },
          {
            title: 'Wrap the app and import the CSS',
            body: 'One layered stylesheet; the provider carries theme, texts and shortcuts.',
            code: landingCode[1]!
          },
          {
            title: 'Use a component',
            body: 'Import only what you need. Props are typed and the defaults are accessible.',
            code: landingCode[2]!
          }
        ]
      },
      featuresTitle: 'Built for real internal apps',
      featuresIntro: 'The same primitives power the shell, the data table and the forms.',
      features: [
        {
          title: 'Accessible by default',
          body: 'APG keyboard patterns, focus management and WCAG 2.2 AA checks.'
        },
        {
          title: 'One shell, many screens',
          body: 'AppShell, Navbar, Sidebar, breadcrumbs and resizable panes.'
        },
        {
          title: 'Data at scale',
          body: 'DataTable with sorting, filters, selection, editing and a responsive card list.'
        },
        {
          title: 'Themeable tokens',
          body: 'Light, dark, high contrast, density and reduced motion from the same tokens.'
        },
        {
          title: 'Forms that help',
          body: 'Labels, errors, summaries, dirty state and async validation.'
        },
        {
          title: 'Zero runtime dependencies',
          body: 'No third-party UI code and no surprise updates in the packages.'
        }
      ],
      frameworksTitle: 'One system, three frameworks',
      frameworksIntro:
        'React is stable today; Angular and Blazor follow the same class and attribute rules.',
      frameworks: [
        { name: 'React', status: 'stable', body: 'The complete component set, the shell and the screens.' },
        {
          name: 'Angular',
          status: 'planned',
          body: 'The same component API on the Angular adapter.'
        },
        {
          name: 'Blazor',
          status: 'planned',
          body: 'Razor components with one shared JavaScript layer.'
        }
      ],
      qualityTitle: 'Measured, not guessed',
      qualityIntro: 'The numbers come from the repository checks and grow with the system.',
      quality: [
        { value: String(stats.unit), label: 'unit tests' },
        { value: String(stats.e2e), label: 'end-to-end checks' },
        { value: String(stats.stories), label: 'accessibility checks' },
        { value: `${stats.dataTableGzipKb} KB`, label: 'DataTable gzip budget' }
      ],
      note: 'No third-party logos, no performance comparisons and no unmeasured claims.',
      ctaTitle: 'See the system in use',
      ctaBody: 'The documentation walks through the tokens, the components and the internal app.',
      ctaPrimary: 'Read the documentation',
      ctaSecondary: 'Open the component catalog',
      demo: {
        live: 'Live',
        project: 'Apollo',
        workspace: 'Workspace',
        sprint: 'Sprint 24',
        task: 'Task',
        owner: 'Owner',
        points: 'Points',
        status: 'Status',
        all: 'All',
        todo: 'Todo',
        inProgress: 'In progress',
        done: 'Done',
        velocity: 'Velocity',
        save: 'Save project',
        saved: 'Project saved',
        tasks: ['Polish tokens', 'Wire DataTable', 'Review the chart', 'Publish the guide'],
        chartTitle: 'Weekly throughput',
        flow: {
          request: 'Request',
          build: 'Build',
          review: 'Review',
          ship: 'Ship',
          selected: 'Selected step'
        },
        editor: {
          label: 'Release note',
          initialHtml: '<p>Write the release note. Try <strong>bold</strong> or a list.</p>'
        }
      },
      showcase: {
        kicker: '02 / See it working',
        title: 'Not screenshots. Working components.',
        intro: 'Each tab is the library itself, running in your browser, with the code that produces it.',
        link: 'Open the page',
        tabs: [
          { label: 'DataTable', benefit: 'Sort, filter, select and page real rows — no second UI library.', hint: 'Click a header or type in the filter.' },
          { label: 'Forms', benefit: 'Labels, hints and errors wired for you, with validation that talks to the user.', hint: 'Leave the name empty and press Save.' },
          { label: 'Buttons', benefit: 'Variants, sizes and icons from the same props, with loading built in.', hint: 'Press a button to see its feedback.' },
          { label: 'Planning', benefit: 'A Kanban board with drag and drop and keyboard moves.', hint: 'Drag a card to another column.' }
        ]
      },
      principles: {
        kicker: '01 / Why ForgeKC',
        title: 'Made to fit your app, not the other way around.',
        intro: 'Four rules hold every component to the same standard.',
        items: [
          { title: 'Customisable to the last detail', body: 'Variants, parts and component defaults without forking.' },
          { title: 'Accessible by default', body: 'APG keyboard patterns, focus management and AA checks.' },
          { title: 'Themeable from one token set', body: 'Light, dark, contrast and density share the same values.' },
          { title: 'Small bundles', body: 'No runtime dependencies and separate entries for heavy views.' }
        ]
      }
    },
    docs: {
      title: 'Documentation',
      intro:
        'Everything you need to run ForgeKC: foundations, the component catalog, guides and the architecture behind the monorepo.',
      startTitle: 'Start here',
      startIntro:
        'The shortest path from an empty app to a working shell. The reference app follows these steps.',
      startSteps: [
        {
          title: 'Install the packages',
          body: 'Components, styles and the shared core.',
          code: quickstartCode[0]!
        },
        {
          title: 'Load the styles once',
          body: 'One layered bundle: reset, tokens, base and components.',
          code: quickstartCode[1]!
        },
        {
          title: 'Wrap the app',
          body: 'Theme, texts and the shortcut engine live in the provider.',
          code: quickstartCode[2]!
        }
      ],
      foundationsTitle: 'Foundations',
      foundationsIntro: 'The decisions that keep every component consistent.',
      foundations: [
        { title: 'Tokens and themes', body: 'DTCG tokens, contrast-checked pairs and four theme axes.' },
        { title: 'Configuration', body: 'One forgekc.config.json drives the components and the CLI.' },
        { title: 'API conventions', body: 'Vocabulary, controlled/uncontrolled props and customization.' },
        { title: 'Layout and UX', body: 'Containers instead of viewports, logical properties and RTL.' },
        { title: 'Accessibility', body: 'APG patterns, focus rules, WCAG 2.2 AA and reduced motion.' },
        { title: 'Security', body: 'Client-side UX hardening with the server always revalidating.' }
      ],
      componentsTitle: 'Component catalog',
      componentsIntro:
        `${stats.contracts} components plus the portal utility. Each ships with a specification, styles and examples.`,
      guidesTitle: 'Guides',
      guidesIntro: 'Task-focused walkthroughs as the system grows.',
      guides: [
        { title: 'Customization', body: 'Variants, tokens and component defaults without forking.' },
        { title: 'i18n (opt-in)', body: 'Texts, ICU plurals and runtime language switching.' },
        { title: 'Update and migration', body: 'Plan, diff, apply and roll back with a 3-way merge.' },
        { title: 'Eject', body: 'Take a component out of the system and keep it compiling.' },
        { title: 'Provenance', body: 'Clean-room declarations and SBOMs for every package.' }
      ],
      cliTitle: 'CLI',
      cliIntro: 'Add ready-made screens to your project, or create a complete admin site.',
      cliCode,
      architectureTitle: 'Architecture',
      architectureIntro: 'Why the code is split the way it is.',
      architecture: [
        { title: 'Layers and primitives', body: 'Tokens, styles, behaviours, core, adapters and extras.' },
        { title: 'Monorepo and packages', body: 'One version line, five public packages and shared vectors.' },
        { title: 'Decision records', body: 'Every irreversible decision is written down before the code.' }
      ],
      statusTitle: 'Project status',
      statusIntro: 'React is usable today; Angular and Blazor are still ahead.',
      note: 'Technical reference pages are in English for now.',
      back: 'Back to the landing page'
    },
    footer: 'ForgeKC — MIT License · built with ForgeKC itself'
  },
  'pt-AO': {
    skip: 'Ir para o conteúdo',
    brandHome: 'Página inicial do ForgeKC',
    nav: { label: 'Principal', footerLabel: 'Rodapé', home: 'Início', docs: 'Documentação', components: 'Componentes' },
    language: 'Idioma',
    theme: { label: 'Tema', light: 'Modo claro', dark: 'Modo escuro' },
    status: {
      label: 'Estado do projecto',
      react: 'React: estável',
      angular: 'Angular: planeado',
      blazor: 'Blazor: planeado'
    },
    controls: {
      version: 'Versão',
      versionLatest: 'latest (em desenvolvimento)',
      versionNone: 'Ainda sem versão estável',
      system: 'Sistema',
      stable: 'estável',
      building: 'em construção',
      noticeAngular: 'O Angular está em construção. Todos os exemplos deste site são React; os mesmos componentes chegam ao Angular mais tarde.',
      noticeBlazor: 'O Blazor está em construção. Todos os exemplos deste site são React; os mesmos componentes chegam ao Blazor mais tarde.',
      noticeLink: 'Estado do projecto'
    },
    landing: {
      eyebrow: 'Forja · React hoje, Angular e Blazor depois',
      title: 'O ForgeKC é um sistema de design React acessível para criar aplicações internas.',
      message:
        'Componentes reais, tokens temáveis e primitivas de layout — escritos de raiz, sem dependências em runtime.',
      primaryCta: 'Começar agora',
      secondaryCta: 'Ver componentes',
      strip: {
        count: 'componentes, uma importação',
        items: [
          { title: 'Menos código', body: 'Uma tabela com ordenação, filtros e paginação é um componente, não um projecto.' },
          { title: 'Uma linha por funcionalidade', body: 'Activa selecção, exportação ou edição com uma única prop.' },
          { title: 'Fácil de usar', body: 'Props tipadas, valores por omissão sensatos e acessibilidade logo de origem.' }
        ]
      },
      panelTitle: 'Ao vivo do sistema de design',
      panelBody: 'Componentes reais, tokens reais e troca de tema real.',
      quickstart: {
        kicker: '03 / Início rápido',
        title: 'Começa em 3 passos',
        intro:
          'De uma aplicação vazia a um ecrã funcional. É o mesmo código que os componentes desta página usam.',
        steps: [
          {
            title: 'Instalar os pacotes',
            body: 'Componentes, estilos e o núcleo partilhado. Corre o monorepo até sair a versão no npm.',
            code: landingCode[0]!
          },
          {
            title: 'Envolver a app e importar o CSS',
            body: 'Uma folha de estilos em camadas; o provider leva o tema, os textos e os atalhos.',
            code: landingCode[1]!
          },
          {
            title: 'Usar um componente',
            body: 'Importa só o que precisas. As props são tipadas e os valores por omissão são acessíveis.',
            code: landingCode[2]!
          }
        ]
      },
      featuresTitle: 'Feito para aplicações internas reais',
      featuresIntro: 'As mesmas primitivas alimentam o shell, a tabela de dados e os formulários.',
      features: [
        { title: 'Acessível por omissão', body: 'Padrões APG, gestão de foco e verificações WCAG 2.2 AA.' },
        { title: 'Um shell, muitos ecrãs', body: 'AppShell, Navbar, Sidebar, breadcrumbs e painéis redimensionáveis.' },
        { title: 'Dados em escala', body: 'DataTable com ordenação, filtros, selecção, edição e lista de cartões responsiva.' },
        { title: 'Tokens temáveis', body: 'Claro, escuro, alto contraste, densidade e movimento reduzido dos mesmos tokens.' },
        { title: 'Formulários que ajudam', body: 'Etiquetas, erros, resumos, estado dirty e validação assíncrona.' },
        { title: 'Sem dependências em runtime', body: 'Sem código de UI de terceiros e sem actualizações surpresa nos pacotes publicados.' }
      ],
      frameworksTitle: 'Um sistema, três frameworks',
      frameworksIntro:
        'React está estável hoje; Angular e Blazor seguem as mesmas regras de classes e atributos.',
      frameworks: [
        { name: 'React', status: 'stable', body: 'O conjunto completo de componentes, o shell e os ecrãs.' },
        { name: 'Angular', status: 'planned', body: 'A mesma API de componentes no adaptador Angular.' },
        { name: 'Blazor', status: 'planned', body: 'Componentes Razor com uma única camada JavaScript partilhada.' }
      ],
      qualityTitle: 'Medido, não adivinhado',
      qualityIntro: 'Os números vêm das verificações do repositório e crescem com o sistema.',
      quality: [
        { value: String(stats.unit), label: 'testes unitários' },
        { value: String(stats.e2e), label: 'verificações end-to-end' },
        { value: String(stats.stories), label: 'verificações de acessibilidade' },
        { value: `${stats.dataTableGzipKb} KB`, label: 'orçamento gzip do DataTable' }
      ],
      note: 'Sem logótipos de terceiros, comparações de desempenho ou afirmações não medidas.',
      ctaTitle: 'Ver o sistema em uso',
      ctaBody: 'A documentação percorre os tokens, os componentes e a aplicação interna.',
      ctaPrimary: 'Ler a documentação',
      ctaSecondary: 'Abrir o catálogo de componentes',
      demo: {
        live: 'Ao vivo',
        project: 'Apollo',
        workspace: 'Espaço de trabalho',
        sprint: 'Sprint 24',
        task: 'Tarefa',
        owner: 'Responsável',
        points: 'Pontos',
        status: 'Estado',
        all: 'Todos',
        todo: 'Por fazer',
        inProgress: 'Em curso',
        done: 'Concluído',
        velocity: 'Velocidade',
        save: 'Guardar projecto',
        saved: 'Projecto guardado',
        tasks: ['Afinar tokens', 'Ligar a DataTable', 'Rever o gráfico', 'Publicar o guia'],
        chartTitle: 'Produção semanal',
        flow: {
          request: 'Pedido',
          build: 'Construir',
          review: 'Revisão',
          ship: 'Publicar',
          selected: 'Passo seleccionado'
        },
        editor: {
          label: 'Nota de lançamento',
          initialHtml: '<p>Escreve a nota de lançamento. Experimenta <strong>negrito</strong> ou uma lista.</p>'
        }
      },
      showcase: {
        kicker: '02 / Vê a funcionar',
        title: 'Não são capturas. São componentes a funcionar.',
        intro: 'Cada separador é a própria biblioteca, a correr no teu navegador, com o código que a produz.',
        link: 'Abrir a página',
        tabs: [
          { label: 'DataTable', benefit: 'Ordena, filtra, selecciona e pagina linhas reais — sem outra biblioteca de UI.', hint: 'Clica num cabeçalho ou escreve no filtro.' },
          { label: 'Formulários', benefit: 'Etiquetas, ajudas e erros ligados por ti, com validação que fala com o utilizador.', hint: 'Deixa o nome vazio e carrega em Guardar.' },
          { label: 'Botões', benefit: 'Variantes, tamanhos e ícones com as mesmas props, com estado de carregamento incluído.', hint: 'Carrega num botão para ver o resultado.' },
          { label: 'Planeamento', benefit: 'Um quadro Kanban com arrastar e largar e movimentos pelo teclado.', hint: 'Arrasta um cartão para outra coluna.' }
        ]
      },
      principles: {
        kicker: '01 / Porquê o ForgeKC',
        title: 'Feito para se adaptar à tua aplicação, não o contrário.',
        intro: 'Quatro regras mantêm todos os componentes no mesmo padrão.',
        items: [
          { title: 'Personalizável até ao último detalhe', body: 'Variantes, partes e valores por omissão sem forkar.' },
          { title: 'Acessível por omissão', body: 'Padrões de teclado APG, gestão de foco e verificações AA.' },
          { title: 'Temável a partir de um conjunto de tokens', body: 'Claro, escuro, contraste e densidade partilham os mesmos valores.' },
          { title: 'Pacotes pequenos', body: 'Sem dependências em runtime e entradas separadas para vistas pesadas.' }
        ]
      }
    },
    docs: {
      title: 'Documentação',
      intro:
        'Tudo o que precisas para usar o ForgeKC: fundamentos, catálogo de componentes, guias e a arquitectura do monorepo.',
      startTitle: 'Começar aqui',
      startIntro:
        'O caminho mais curto de uma aplicação vazia até um shell funcional. A aplicação de referência segue exactamente estes passos.',
      startSteps: [
        { title: 'Instalar os pacotes', body: 'Componentes, estilos e o núcleo partilhado.', code: quickstartCode[0]! },
        { title: 'Carregar os estilos uma vez', body: 'Um único bundle em camadas: reset, tokens, base e componentes.', code: quickstartCode[1]! },
        { title: 'Envolver a aplicação', body: 'Tema, textos e motor de atalhos vivem no provider.', code: quickstartCode[2]! }
      ],
      foundationsTitle: 'Fundamentos',
      foundationsIntro: 'As decisões que mantêm todos os componentes coerentes.',
      foundations: [
        { title: 'Tokens e temas', body: 'Tokens DTCG, pares com contraste verificado e quatro eixos de tema.' },
        { title: 'Configuração', body: 'Um forgekc.config.json alimenta os componentes e a CLI.' },
        { title: 'Convenções de API', body: 'Vocabulário, props controladas/não controladas e personalização.' },
        { title: 'Layout e UX', body: 'Contentores em vez de viewports, propriedades lógicas e RTL.' },
        { title: 'Acessibilidade', body: 'Padrões APG, regras de foco, WCAG 2.2 AA e movimento reduzido.' },
        { title: 'Segurança', body: 'Endurecimento de UX no cliente, com o servidor sempre a revalidar.' }
      ],
      componentsTitle: 'Catálogo de componentes',
      componentsIntro:
        `${stats.contracts} componentes mais o utilitário portal. Cada um traz especificação, estilos e exemplos.`,
      guidesTitle: 'Guias',
      guidesIntro: 'Passo-a-passo focado em tarefas, à medida que o sistema cresce.',
      guides: [
        { title: 'Personalização', body: 'Variantes, tokens e valores por omissão sem forkar o componente.' },
        { title: 'i18n (opcional)', body: 'Textos, plurais ICU e troca de idioma em runtime.' },
        { title: 'Actualização e migração', body: 'Planear, comparar, aplicar e reverter com merge a 3 vias.' },
        { title: 'Eject', body: 'Retirar um componente do sistema e continuar a compilar.' },
        { title: 'Proveniência', body: 'Declarações clean-room e SBOMs para cada pacote.' }
      ],
      cliTitle: 'CLI',
      cliIntro: 'Adicionar ecrãs prontos ao seu projecto, ou criar um site de administração completo.',
      cliCode,
      architectureTitle: 'Arquitectura',
      architectureIntro: 'Porque o código está dividido como está.',
      architecture: [
        { title: 'Camadas e primitivas', body: 'Tokens, estilos, comportamentos, núcleo, adaptadores e extras.' },
        { title: 'Monorepo e pacotes', body: 'Uma linha de versão, cinco pacotes públicos e vectores partilhados.' },
        { title: 'Registos de decisão', body: 'Cada decisão irreversível é escrita antes do código.' }
      ],
      statusTitle: 'Estado do projecto',
      statusIntro: 'React já é utilizável; Angular e Blazor ainda vêm a caminho.',
      note: 'As páginas técnicas de referência ficam em inglês por agora.',
      back: 'Voltar à landing'
    },
    footer: 'ForgeKC — licença MIT · construído com o próprio ForgeKC'
  }
};
