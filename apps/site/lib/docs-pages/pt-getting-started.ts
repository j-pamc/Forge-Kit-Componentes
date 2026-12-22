import type { DocsPageDef } from '../docs';

/** TASK-064: Portuguese bodies for the Getting started and Customize guides. */
export const ptGettingStarted: DocsPageDef[] = [
  {
    slug: 'install',
    title: 'Instalar',
    intro:
      'A ForgeKC ainda não está publicada no npm. A forma suportada de a usar hoje é clonar o monorepo, instalar o workspace com pnpm e correr a demonstração ou o site localmente.',
    sections: [
      {
        id: 'requirements',
        title: 'Requisitos',
        body: 'O package.json da raiz fixa o gestor de pacotes com packageManager: pnpm@12.18.0; o pnpm instala essa versão quando o Corepack está ativo. Não existe um campo engines, por isso o requisito de Node vem do README.md: Node 24 ou mais recente.'
      },
      {
        id: 'clone-and-install',
        title: 'Clonar e instalar',
        body: 'O repositório é um workspace pnpm. O pnpm-workspace.yaml cobre packages/* e apps/* e permite o script de build do esbuild; as restantes dependências instalam sem scripts de ciclo de vida. Execute uma única instalação a partir da raiz para que as ligações do workspace resolvam.'
      },
      {
        id: 'run-the-demo',
        title: 'Correr a demonstração',
        body: 'pnpm dev constrói primeiro os pacotes partilhados (@forgekc/core, @forgekc/behaviors, @forgekc/styles e @forgekc/tokens) com o turbo e depois inicia a aplicação Next.js em apps/demo-next. A demonstração ouve em http://localhost:3000 e inclui /showcase, /workspace e os ecrãs principais.'
      },
      {
        id: 'run-the-site',
        title: 'Correr o site',
        body: 'pnpm dev:site faz as mesmas construções e inicia o site de documentação com next dev -p 3200, como está definido em apps/site/package.json. O site ouve em http://localhost:3200 e serve as páginas em inglês e as versões /pt-AO, /fr e /es.'
      },
      {
        id: 'verify-the-install',
        title: 'Verificar a instalação',
        body: 'pnpm typecheck corre o typecheck do turbo, que constrói primeiro as dependências do workspace. pnpm test corre os testes unitários com as mesmas construções. pnpm test:e2e constrói as duas aplicações Next e corre o Playwright, por isso precisa dos binários dos navegadores.'
      },
      {
        id: 'not-on-npm',
        title: 'Ainda não está no npm',
        body: 'Nada foi publicado no npm, por isso ainda não existe um pnpm add que funcione. O packages/react/package.json já declara a versão 0.0.1 e publishConfig com acesso público e provenance, e as releases são preparadas com changesets, mas a primeira publicação ainda não aconteceu.',
        bullets: [
          'Não instale os pacotes @forgekc a partir do registry; use os pacotes do workspace.',
          'A página de introdução em apps/site/lib/docs.ts marca o comando de instalação como pendente da primeira release.',
          'A demonstração e o site consomem os pacotes com ligações workspace:*, não através do npm.'
        ]
      },
      {
        id: 'consumer-packages',
        title: 'Os três pacotes que uma aplicação importa',
        body: 'Uma aplicação React importa @forgekc/react para os componentes e o ForgeKCProvider, @forgekc/styles para o bundle CSS em camadas e @forgekc/core para os ícones, o calendário gregoriano e o motor de atalhos. @forgekc/behaviors entra como peer do React e @forgekc/tokens é a entrada de construção do CSS. Para servir apenas o CSS usado, importe @forgekc/styles/base.css uma vez e depois entradas como @forgekc/styles/components/button.css; o manifest.json em dist/components lista as dependências de cada entrada.'
      }
    ]
  },
  {
    slug: 'approach',
    title: 'Abordagem',
    intro:
      'A ForgeKC é escrita de raiz a partir de especificações públicas. Esta página explica as decisões que mantêm a biblioteca previsível: contrato antes do código, um único vocabulário de props e CSS em camadas.',
    sections: [
      {
        id: 'contract-first',
        title: 'Contrato antes do código',
        body: 'Cada componente começa com uma especificação escrita no repositório. A especificação descreve os estados, o comportamento de teclado, a acessibilidade e os testes obrigatórios. O código só é escrito depois de o contrato estar aprovado, o que evita decisões escondidas na implementação.'
      },
      {
        id: 'one-vocabulary',
        title: 'Um vocabulário',
        body: 'As props usam os mesmos nomes em todos os componentes: size, tone, variant, error, items, value, open e onChange. Um nome novo só entra se o conceito for realmente novo. Esta consistência reduz o custo de aprender a biblioteca e torna os codemods seguros.'
      },
      {
        id: 'layered-css',
        title: 'CSS em camadas',
        body: 'O CSS usa @layer para que o reset, os tokens, a base, os componentes e os estados tenham uma ordem previsível. As aplicações podem substituir estilos sem lutar contra especificidade acidental e podem carregar apenas as entradas de que precisam.'
      },
      {
        id: 'accessibility',
        title: 'Acessibilidade por defeito',
        body: 'Os componentes seguem os padrões APG quando existem, usam elementos nativos sempre que possível e testam teclado, foco, contraste e anúncios. A acessibilidade não é uma camada opcional: faz parte do contrato e dos critérios de conclusão.'
      }
    ]
  },
  {
    slug: 'css-variables',
    title: 'Variáveis CSS',
    intro:
      'Os design tokens são expostos como variáveis CSS com o prefixo --fkc-. Esta página explica a gramática dos nomes, as camadas e a forma de substituir um token sem quebrar o tema.',
    sections: [
      {
        id: 'grammar',
        title: 'Gramática dos nomes',
        body: 'Cada variável segue o padrão --fkc-<categoria>-<nome>. As categorias principais são color, space, radius, shadow, text, weight e stroke. Os valores vivem em packages/tokens e são gerados para CSS e para os tipos TypeScript, por isso o mesmo token tem o mesmo nome em todo o lado.'
      },
      {
        id: 'layers',
        title: 'Camadas',
        body: 'O bundle declara as camadas fkc.reset, fkc.tokens, fkc.base, fkc.components e fkc.states. A ordem é intencional: o reset não vence os componentes e os estados vencem o estilo base. Uma aplicação pode acrescentar as suas próprias camadas depois destas.'
      },
      {
        id: 'overrides',
        title: 'Substituições',
        body: 'Para mudar um token num tema, redefina a variável num seletor com maior especificidade, como :root[data-theme="brand"]. Evite valores literais nos componentes; use var(--fkc-...) para que o modo escuro, o alto contraste e a densidade continuem a funcionar.'
      },
      {
        id: 'components',
        title: 'Tokens por componente',
        body: 'Cada componente documenta os tokens que lê, por exemplo --fkc-button-height ou --fkc-dialog-width. Os valores são calculados a partir dos tokens globais, por isso alterar a base propaga-se sem editar o componente.'
      }
    ]
  },
  {
    slug: 'javascript',
    title: 'JavaScript e React',
    intro:
      'A ForgeKC é uma biblioteca React, mas o núcleo de comportamento, os tokens e os ícones não dependem de React. Esta página explica o provider, os hooks e a forma de integrar os componentes numa aplicação.',
    sections: [
      {
        id: 'provider',
        title: 'Provider',
        body: 'O ForgeKCProvider é um componente cliente que guarda o modo de tema, a configuração validada, o idioma, o mapa de ícones e os textos combinados. Coloque-o uma vez perto da raiz. Os componentes leem o contexto com os hooks internos e nunca precisam de props repetidas em cada instância.'
      },
      {
        id: 'hooks',
        title: 'Hooks',
        body: 'Os hooks públicos incluem useToast, useConfirm, useDialog, useFormField e useShortcut. Cada hook falha de forma explícita em desenvolvimento quando o provider correspondente não existe, em vez de falhar em silêncio. Os hooks devolvem funções estáveis para que os efeitos não disparem em cada render.'
      },
      {
        id: 'controlled',
        title: 'Controlado e não controlado',
        body: 'Os componentes aceitam value e defaultValue, open e defaultOpen, ou selected e defaultSelected. Quando a aplicação passa o valor, o componente é controlado e não guarda estado próprio. Quando passa apenas o defaultValue, o componente gere o estado e continua a chamar onChange.'
      },
      {
        id: 'ssr',
        title: 'Renderização no servidor',
        body: 'Os componentes que usam APIs do browser têm a diretiva use client. O Portal só monta os filhos depois da hidratação, o ThemeScript aplica o tema antes da primeira pintura e os componentes não leem localStorage durante o render. Isto mantém a hidratação determinística.'
      }
    ]
  },
  {
    slug: 'browsers-devices',
    title: 'Navegadores e dispositivos',
    intro:
      'A biblioteca é testada nos motores Chromium e WebKit, com uma matriz de tamanhos e modos. Esta página regista o que está verificado, o que é opcional e o que ainda precisa de revisão manual.',
    sections: [
      {
        id: 'browsers',
        title: 'Navegadores',
        body: 'Os testes end-to-end correm em Chromium e WebKit através do Playwright. O Firefox é opcional e não faz parte das execuções verdes, por isso o comportamento de teclado e dos popups nesse motor ainda não está confirmado.'
      },
      {
        id: 'sizes',
        title: 'Tamanhos',
        body: 'A matriz cobre 320 px, 768 px, 1024 px e 1440 px. Os componentes usam content queries quando precisam de responder ao contentor, não apenas ao viewport. A densidade compacta e o alvo mínimo de 44 px em ponteiros grossos são testados.'
      },
      {
        id: 'themes',
        title: 'Temas e contraste',
        body: 'Os testes cobrem o modo claro, o modo escuro, o alto contraste e o modo forçado pelo sistema. O anel de foco mantém-se visível em forced-colors. As cores personalizadas avisam em desenvolvimento quando o par texto/fundo não atinge o contraste mínimo.'
      },
      {
        id: 'manual',
        title: 'Revisão manual',
        body: 'A revisão nativa dos pacotes pt-AO, fr e es ainda não foi feita. Os leitores de ecrã e a regressão visual continuam a ser verificações manuais; o site documenta o que foi medido e evita afirmar suporte que não foi observado.'
      }
    ]
  },
  {
    slug: 'accessibility',
    title: 'Acessibilidade',
    intro:
      'A acessibilidade faz parte do contrato de cada componente. Esta página resume as regras partilhadas, as ferramentas usadas e os pontos que exigem verificação humana.',
    sections: [
      {
        id: 'semantics',
        title: 'Semântica',
        body: 'Os componentes usam elementos nativos sempre que possível: button, a, fieldset, table, dialog e input. Quando um padrão APG exige roles compostos, o componente replica o comportamento de teclado e mantém os roles e atributos ARIA descritos na especificação.'
      },
      {
        id: 'keyboard',
        title: 'Teclado',
        body: 'Todos os controlos são alcançáveis por Tab e ativáveis por Enter ou Espaço. Os padrões compostos usam setas, Home e End, Escape e Tab com foco preso apenas quando o conteúdo é modal. Os testes cobrem a ordem de foco, o retorno de foco e a prevenção do foco a sair de um diálogo.'
      },
      {
        id: 'announcements',
        title: 'Anúncios',
        body: 'Os erros de formulário são ligados com aria-describedby, os estados de carregamento usam aria-busy e os anúncios dinâmicos usam LiveRegion. O texto acompanha sempre a cor, para que a informação não dependa apenas do tom.'
      },
      {
        id: 'tests',
        title: 'Testes',
        body: 'A suite usa axe para violações automáticas e testes de teclado para o comportamento observável. A revisão com NVDA e VoiceOver é manual e está registada em docs/reviews; uma falha encontrada aí deve gerar uma tarefa com passos de reprodução.'
      }
    ]
  },
  {
    slug: 'customize-options',
    title: 'Opções de personalização',
    intro:
      'O ForgeKCProvider recebe o modo de tema, os textos, o idioma, a configuração, o mapa de ícones e os filhos. Esta página lista as props, a precedência dos textos e a forma de registar ícones adicionais.',
    sections: [
      {
        id: 'props',
        title: 'Props do provider',
        body: 'mode escolhe claro, escuro ou sistema; manageTheme permite desligar a gestão automática; locale escolhe um pacote de mensagens; texts substitui chaves; icons acrescenta ícones; config ativa funcionalidades como atalhos e defaults de componentes. Todas as props são opcionais e o provider nunca exige um router.'
      },
      {
        id: 'texts',
        title: 'Precedência dos textos',
        body: 'A resolução vai do mais específico para o mais geral: a prop texts da instância, a prop texts do provider, o pacote do locale e o registo inglês. O provider combina o pacote com os texts e os components leem uma única chave.'
      },
      {
        id: 'locales',
        title: 'Idiomas',
        body: 'O núcleo inclui os pacotes pt-AO, fr e es. O messagesForLocale ignora a caixa e recua para a língua base, por isso fr-CA usa fr e pt usa pt-AO. Um idioma desconhecido não é erro: a página renderiza o registo inglês.'
      },
      {
        id: 'icons',
        title: 'Ícones',
        body: 'O mapa icons estende o conjunto por nome e a mesma definição fica disponível em Icon. O conjunto principal tem 91 ícones e o estendido 115; ambos são documentados no catálogo do site e podem ser substituídos por ícones da aplicação sem alterar o componente.'
      }
    ]
  },
  {
    slug: 'prop-conventions',
    title: 'Convenções de props',
    intro:
      'Um nome por conceito. Esta página é a referência curta para escolher a prop certa e para saber o que o gate de convenções verifica antes de uma alteração entrar.',
    sections: [
      {
        id: 'names',
        title: 'Nomes canónicos',
        body: 'value e defaultValue para o valor, open e defaultOpen para a abertura, checked e defaultChecked para seleção booleana, selected e onSelect para o item escolhido, size para sm, md e lg, tone para a semântica e variant para a forma. onChange recebe o valor, nunca o evento.'
      },
      {
        id: 'messages',
        title: 'Mensagens',
        body: 'label nomeia o campo, hint ajuda e error é o único canal de erro: um booleano marca o campo inválido e uma string é também a mensagem visível. O alias errorMessage foi removido antes da primeira publicação.'
      },
      {
        id: 'booleans',
        title: 'Booleanos positivos',
        body: 'As props booleanas são positivas e falsas por defeito: disabled, readOnly, required, loading, fullWidth. Não existem isDisabled, notRequired ou enableX. As exceções estão documentadas na especificação do componente.'
      },
      {
        id: 'gate',
        title: 'Gate automático',
        body: 'O teste prop-names compara a API gerada com a tabela de convenções e falha perante um novo alias. O gate pode encolher a lista de exceções, mas não pode acrescentar uma sem revisão da convenção.'
      }
    ]
  },
  {
    slug: 'motion-and-rtl',
    title: 'Movimento e RTL',
    intro:
      'As transições são opcionais e respeitam prefers-reduced-motion. A estrutura suporta direção RTL com propriedades lógicas, embora nenhum pacote de idioma RTL esteja incluído.',
    sections: [
      {
        id: 'motion',
        title: 'Movimento',
        body: 'As animações usam transições CSS curtas e desligam-se quando o utilizador pede menos movimento. O conteúdo não depende da animação para aparecer: uma transição cancelada deixa o componente num estado válido. O movimento nunca é a única forma de perceber uma mudança. Uma transição interrompida não deixa estilos pendentes no elemento.'
      },
      {
        id: 'rtl',
        title: 'Direção',
        body: 'O CSS usa propriedades lógicas como margin-inline e inset-inline, e os componentes leem a direção do documento. As setas e os popups espelham a posição quando dir="rtl". Não há um locale RTL incluído; a estrutura está pronta, mas precisa de um pacote de mensagens próprio.'
      },
      {
        id: 'reduced',
        title: 'Redução de movimento',
        body: 'Com prefers-reduced-motion: reduce, as transições tornam-se instantâneas e os carrosséis não avançam automaticamente. O estado final é sempre alcançável e os testes verificam que a preferência é respeitada. Uma animação nunca transporta informação que não exista também no estado estático.'
      }
    ]
  }
];
