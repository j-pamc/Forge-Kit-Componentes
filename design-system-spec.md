# MyLib — Design System Specification
> Versão 1.0 · Multi-framework (React · Angular · Blazor)

---

## Índice

1. [Filosofia & Arquitectura](#1-filosofia--arquitectura)
2. [Token System](#2-token-system)
3. [security.config](#3-securityconfig)
4. [shortcuts.config — Atalhos de Teclado](#4-shortcutsconfig--atalhos-de-teclado)
5. [navigation.config — Navegação entre Ecrãs](#5-navigationconfig--navegação-entre-ecrãs)
6. [Sistema Responsivo & Adaptativo](#6-sistema-responsivo--adaptativo)
7. [Padrões UX/UI & Boas Práticas](#7-padrões-uxui--boas-práticas)
8. [Sistema de Drag & Drop](#8-sistema-de-drag--drop)
9. [Sistema de Context Menu](#9-sistema-de-context-menu)
10. [Componentes — Documentação Detalhada](#10-componentes--documentação-detalhada)
11. [Estratégia de Testes](#11-estratégia-de-testes)
12. [Estrutura do Monorepo](#12-estrutura-do-monorepo)
13. [Roadmap de Implementação](#13-roadmap-de-implementação)

---

## 1. Filosofia & Arquitectura

### Princípios Fundamentais

**Uma verdade visual, três saídas.** O tema vive em tokens CSS — todos os frameworks lêem as mesmas variáveis. O que muda por framework é apenas o mecanismo de entrega.

**Zero valores hard-coded nos componentes.** Qualquer cor, espaçamento, sombra ou animação referencia uma variável CSS. Mudar `data-theme="glass"` no `<html>` reflecte em todo o sistema sem recompilação.

**Configuração, não código.** Comportamento de segurança, atalhos, navegação e tema são definidos em ficheiros de configuração — os componentes lêem-nos, não os definem.

**Componentes headless na camada lógica.** A lógica de comportamento (state machines, validators, a11y) vive separada da apresentação visual. Isso permite que React, Angular e Blazor partilhem o mesmo comportamento com aparência idêntica.

### As 3 Camadas

```
┌─────────────────────────────────────────────────────┐
│  Layer 2 — ADAPTERS                                 │
│  React (JSX + hooks)                                │
│  Angular (Standalone Components + services)         │
│  Blazor (Razor Components + C# code-behind)         │
├─────────────────────────────────────────────────────┤
│  Layer 1 — CORE                                     │
│  Lógica TypeScript pura (React + Angular)           │
│  Lógica C# pura (Blazor)                            │
│  Validators, formatters, state machines             │
├─────────────────────────────────────────────────────┤
│  Layer 0 — TOKENS                                   │
│  JSON W3C DTCG → Style Dictionary                   │
│  Output: CSS vars, SCSS, TS constants, C# consts    │
└─────────────────────────────────────────────────────┘
```

### Packages

| Package | Distribuição | Conteúdo |
|---|---|---|
| `@mylib/tokens` | npm | CSS vars, JSON, SCSS, TS constants |
| `@mylib/core` | npm | Lógica TS partilhada, validators, utils |
| `@mylib/react` | npm | Componentes React + ThemeProvider |
| `@mylib/angular` | npm | Módulo Angular + ThemeService |
| `MyLib.Blazor` | NuGet | Razor Class Library + CSS isolation |

---

## 2. Token System

### Hierarquia de 3 Tiers

#### Tier 1 — Primitivos (nunca usados directamente nos componentes)
```json
{
  "color": {
    "blue": { "500": "#3B82F6", "600": "#2563EB" }
  },
  "space": { "4": "16px", "8": "32px" },
  "radius": { "sm": "4px", "md": "8px", "lg": "16px" },
  "shadow": { "md": "0 4px 12px rgba(0,0,0,.12)" },
  "duration": { "fast": "150ms", "normal": "300ms", "slow": "500ms" }
}
```

#### Tier 2 — Semânticos (o que os componentes consomem)
```css
:root {
  /* Cor */
  --color-primary:          #6C63FF;
  --color-primary-hover:    #5A52E0;
  --color-secondary:        #FF6584;
  --color-success:          #22C55E;
  --color-warning:          #F59E0B;
  --color-danger:           #EF4444;
  --color-info:             #3B82F6;

  /* Superfície */
  --color-surface:          #FFFFFF;
  --color-surface-raised:   #F9FAFB;
  --color-surface-overlay:  rgba(0,0,0,.5);
  --color-border:           #E5E7EB;
  --color-border-strong:    #D1D5DB;

  /* Texto */
  --color-text:             #111827;
  --color-text-muted:       #6B7280;
  --color-text-disabled:    #9CA3AF;
  --color-text-on-primary:  #FFFFFF;

  /* Tipografia */
  --font-family-sans:       'Inter', system-ui, sans-serif;
  --font-family-mono:       'JetBrains Mono', monospace;
  --font-size-xs:           0.75rem;
  --font-size-sm:           0.875rem;
  --font-size-md:           1rem;
  --font-size-lg:           1.125rem;
  --font-size-xl:           1.25rem;
  --font-size-2xl:          1.5rem;
  --font-size-3xl:          1.875rem;
  --font-size-4xl:          2.25rem;

  /* Espaçamento */
  --spacing-1: 4px;   --spacing-2: 8px;
  --spacing-3: 12px;  --spacing-4: 16px;
  --spacing-5: 20px;  --spacing-6: 24px;
  --spacing-8: 32px;  --spacing-10: 40px;
  --spacing-12: 48px; --spacing-16: 64px;

  /* Radius */
  --radius-sm:   4px;
  --radius-md:   8px;
  --radius-lg:   12px;
  --radius-xl:   16px;
  --radius-full: 9999px;

  /* Sombras */
  --shadow-sm:  0 1px 3px rgba(0,0,0,.08);
  --shadow-md:  0 4px 12px rgba(0,0,0,.10);
  --shadow-lg:  0 8px 24px rgba(0,0,0,.12);
  --shadow-xl:  0 16px 48px rgba(0,0,0,.16);

  /* Z-index */
  --z-dropdown: 1000;
  --z-sticky:   1100;
  --z-overlay:  1200;
  --z-modal:    1300;
  --z-toast:    1400;
  --z-tooltip:  1500;

  /* Animação */
  --duration-fast:   150ms;
  --duration-normal: 300ms;
  --duration-slow:   500ms;
  --easing-default:  cubic-bezier(0.4, 0, 0.2, 1);
  --easing-bounce:   cubic-bezier(0.34, 1.56, 0.64, 1);
  --easing-in:       cubic-bezier(0.4, 0, 1, 1);
  --easing-out:      cubic-bezier(0, 0, 0.2, 1);
}
```

#### Tier 3 — Tokens de componente (scope específico)
```css
/* Exemplo: Button */
--btn-bg-primary:     var(--color-primary);
--btn-color-primary:  var(--color-text-on-primary);
--btn-radius:         var(--radius-md);
--btn-padding-y:      var(--spacing-2);
--btn-padding-x:      var(--spacing-4);
--btn-font-size:      var(--font-size-sm);
--btn-transition:     var(--duration-fast) var(--easing-default);
```

### Presets de Tema

Activados via `data-theme="X"` no elemento `<html>`.

```css
/* Glassmorphism */
[data-theme="glass"] {
  --color-surface:         rgba(255, 255, 255, 0.12);
  --color-surface-raised:  rgba(255, 255, 255, 0.18);
  --color-border:          rgba(255, 255, 255, 0.20);
  --shadow-md: 0 8px 32px rgba(31, 38, 135, 0.37);
  --glass-blur: blur(16px);
  --glass-border: 1px solid rgba(255,255,255,0.18);
}

/* Neumorphism */
[data-theme="neu"] {
  --color-surface: #E0E5EC;
  --shadow-md: 8px 8px 16px #BEBEBE, -8px -8px 16px #FFFFFF;
  --shadow-sm: 4px 4px 8px #BEBEBE, -4px -4px 8px #FFFFFF;
}

/* Dark Mode */
[data-theme="dark"], @media (prefers-color-scheme: dark) {
  --color-surface:      #1F2937;
  --color-surface-raised: #111827;
  --color-text:         #F9FAFB;
  --color-text-muted:   #9CA3AF;
  --color-border:       #374151;
}
```

---

## 3. security.config

**Ficheiro:** `security.config.ts` (React/Angular) / `SecurityConfig.cs` (Blazor)

Este ficheiro é a única fonte de verdade de segurança do sistema. Nenhum componente bypassa estas regras.

```typescript
// security.config.ts
export const SecurityConfig = {

  // ── Sanitização de HTML (RichText, Editor) ──────────────────
  sanitization: {
    mode: 'strict',                   // 'strict' | 'permissive' | 'none'
    allowedTags: [
      'p', 'br', 'strong', 'em', 'u', 's', 'a',
      'ul', 'ol', 'li', 'blockquote', 'code', 'pre',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
      'img'
    ],
    allowedAttributes: {
      'a':   ['href', 'target', 'rel'],
      'img': ['src', 'alt', 'width', 'height'],
      '*':   ['class']
    },
    forbidAttributes: ['style', 'onclick', 'onerror', 'onload'],
    forbidSchemes:    ['javascript', 'vbscript', 'data'],
    forceAnchorBlank: true,           // força target="_blank" + rel="noopener"
  },

  // ── Limites de input ────────────────────────────────────────
  inputLimits: {
    text:       { maxLength: 500 },
    textarea:   { maxLength: 5000 },
    richText:   { maxLength: 50000 },
    email:      { maxLength: 254 },
    url:        { maxLength: 2048 },
    password:   { minLength: 8, maxLength: 128 },
    search:     { maxLength: 200, debounceMs: 300 },
    otp:        { length: 6, allowedChars: /^[0-9]$/ },
    filename:   { maxLength: 255, forbidChars: /[<>:"\/\\|?*]/ },
  },

  // ── Upload de ficheiros ─────────────────────────────────────
  fileUpload: {
    maxFileSizeBytes: 10 * 1024 * 1024,   // 10MB
    maxTotalSizeBytes: 50 * 1024 * 1024,  // 50MB total
    maxFiles: 20,
    allowedMimeTypes: [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain', 'text/csv',
    ],
    validateMimeFromContent: true,        // valida magic bytes, não só extensão
    stripExifData: true,                  // remove metadata de imagens
    previewPolicy: 'safe-only',           // só imagens e PDF em preview
  },

  // ── CSP — Content Security Policy ──────────────────────────
  csp: {
    enabled: true,
    reportOnly: false,
    directives: {
      defaultSrc:  ["'self'"],
      scriptSrc:   ["'self'"],
      styleSrc:    ["'self'", "'unsafe-inline'"],
      imgSrc:      ["'self'", 'data:', 'blob:'],
      connectSrc:  ["'self'"],
      fontSrc:     ["'self'", 'https://fonts.gstatic.com'],
      frameSrc:    ["'none'"],
      objectSrc:   ["'none'"],
    },
  },

  // ── Rate limiting (para campos com chamadas async) ──────────
  rateLimiting: {
    asyncValidation: { maxRequests: 10, windowMs: 60_000 },
    search:          { maxRequests: 30, windowMs: 60_000 },
    fileUpload:      { maxRequests: 5,  windowMs: 60_000 },
  },

  // ── Campos sensíveis ────────────────────────────────────────
  sensitiveFields: {
    maskInLogs:    ['password', 'token', 'secret', 'cvv', 'ssn'],
    disableCopy:   ['password', 'cvv'],
    disablePaste:  ['confirmPassword'],
    autocompleteOff: ['password', 'cvv', 'otp'],
    hiddenInPrint: ['password', 'token', 'cvv', 'ssn'],
  },

  // ── Formulários ─────────────────────────────────────────────
  forms: {
    csrfHeaderName: 'X-CSRF-Token',    // injectado automaticamente nos forms
    encodeOnSubmit: true,              // encode de entidades HTML antes de submit
    doubleSubmitPrevention: true,      // bloqueia duplo submit enquanto loading
    idleTimeout: 30 * 60 * 1000,      // 30 min → aviso de sessão expirada
  },

} satisfies SecurityConfigSchema;
```

```csharp
// SecurityConfig.cs (Blazor)
public static class SecurityConfig
{
    public static SanitizationOptions Sanitization => new()
    {
        Mode = SanitizationMode.Strict,
        AllowedTags = new[] { "p", "strong", "em", "a", "ul", "ol", "li" },
        ForbidAttributes = new[] { "style", "onclick", "onerror" },
    };

    public static InputLimits Limits => new()
    {
        Text        = new() { MaxLength = 500 },
        Textarea    = new() { MaxLength = 5000 },
        Password    = new() { MinLength = 8, MaxLength = 128 },
    };

    public static FileUploadOptions FileUpload => new()
    {
        MaxFileSizeBytes   = 10 * 1024 * 1024,
        ValidateMimeContent = true,
        AllowedMimeTypes   = new[] { "image/jpeg", "image/png", "application/pdf" },
    };
}
```

---

## 4. shortcuts.config — Atalhos de Teclado

Dois domínios de atalhos: **navegação global** (mover entre ecrãs) e **atalhos de elemento** (interagir com tabelas, listas, formulários).

### 4.1 Princípios de Design de Atalhos

- Não sobrepor atalhos do sistema operativo ou do browser
- Não sobrepor atalhos de screen readers (JAWS, NVDA, VoiceOver)
- Atalhos de uma só tecla apenas dentro de componentes com foco explícito
- Sempre mostrar atalho no tooltip do elemento correspondente
- Permitir desactivar ou remapear atalhos
- Testar em QWERTY, AZERTY, e layouts internacionais

### 4.2 Ficheiro de Configuração

```typescript
// shortcuts.config.ts
export const ShortcutsConfig = {

  // ── NAVEGAÇÃO GLOBAL ────────────────────────────────────────
  // Activam sempre, independente do foco actual
  global: {
    search:         { keys: ['/', 'Ctrl+K', 'Cmd+K'],  description: 'Abrir busca global' },
    commandMenu:    { keys: ['Ctrl+P', 'Cmd+P'],        description: 'Paleta de comandos' },
    help:           { keys: ['?'],                      description: 'Atalhos de teclado (este painel)' },
    settings:       { keys: ['Ctrl+,', 'Cmd+,'],        description: 'Abrir definições' },
    notifications:  { keys: ['Ctrl+Shift+N'],           description: 'Ver notificações' },
    back:           { keys: ['Alt+ArrowLeft'],           description: 'Voltar atrás (histórico)' },
    forward:        { keys: ['Alt+ArrowRight'],          description: 'Avançar (histórico)' },
    toggleSidebar:  { keys: ['Ctrl+B', 'Cmd+B'],        description: 'Colapsar/expandir sidebar' },
    toggleTheme:    { keys: ['Ctrl+Shift+L'],            description: 'Alternar dark/light mode' },
    focusNavbar:    { keys: ['F6'],                      description: 'Focar barra de navegação' },
    focusMain:      { keys: ['Shift+F6'],                description: 'Focar conteúdo principal' },
    closeModal:     { keys: ['Escape'],                  description: 'Fechar modal/drawer/overlay' },
    skipToMain:     { keys: ['Alt+1'],                   description: 'Saltar para conteúdo principal' },
    skipToNav:      { keys: ['Alt+2'],                   description: 'Saltar para navegação' },
  },

  // ── NAVEGAÇÃO ENTRE ITENS (quando foco está na navbar/menu) ─
  navigation: {
    nextItem:       { keys: ['ArrowDown', 'ArrowRight'], description: 'Próximo item' },
    prevItem:       { keys: ['ArrowUp', 'ArrowLeft'],    description: 'Item anterior' },
    expandItem:     { keys: ['ArrowRight', 'Enter'],     description: 'Expandir sub-menu' },
    collapseItem:   { keys: ['ArrowLeft', 'Escape'],     description: 'Colapsar sub-menu' },
    firstItem:      { keys: ['Home'],                    description: 'Primeiro item' },
    lastItem:       { keys: ['End'],                     description: 'Último item' },
    activate:       { keys: ['Enter', 'Space'],          description: 'Activar / navegar' },
  },

  // ── TABELA / DATA GRID ──────────────────────────────────────
  table: {
    nextRow:        { keys: ['ArrowDown', 'j'],  description: 'Linha seguinte' },
    prevRow:        { keys: ['ArrowUp', 'k'],    description: 'Linha anterior' },
    nextCell:       { keys: ['ArrowRight', 'Tab'], description: 'Célula seguinte' },
    prevCell:       { keys: ['ArrowLeft', 'Shift+Tab'], description: 'Célula anterior' },
    firstRow:       { keys: ['Home', 'Ctrl+Home'], description: 'Primeira linha' },
    lastRow:        { keys: ['End', 'Ctrl+End'],   description: 'Última linha' },
    firstCell:      { keys: ['Ctrl+ArrowLeft'],    description: 'Primeira célula da linha' },
    lastCell:       { keys: ['Ctrl+ArrowRight'],   description: 'Última célula da linha' },
    selectRow:      { keys: ['Space'],             description: 'Seleccionar/desseleccionar linha' },
    selectAll:      { keys: ['Ctrl+A', 'Cmd+A'],   description: 'Seleccionar tudo' },
    selectRange:    { keys: ['Shift+ArrowDown'],   description: 'Selecção em range' },
    editCell:       { keys: ['F2', 'Enter'],        description: 'Entrar em modo de edição' },
    confirmEdit:    { keys: ['Enter', 'Tab'],        description: 'Confirmar edição' },
    cancelEdit:     { keys: ['Escape'],             description: 'Cancelar edição' },
    sortColumn:     { keys: ['Alt+Enter'],          description: 'Ordenar pela coluna em foco' },
    deleteRow:      { keys: ['Delete', 'Backspace'], description: 'Apagar linha(s) seleccionada(s)' },
    openDetail:     { keys: ['Enter'],              description: 'Abrir detalhe da linha' },
    openContextMenu:{ keys: ['Shift+F10', 'ContextMenu'], description: 'Menu de contexto' },
    refresh:        { keys: ['F5', 'Ctrl+R'],       description: 'Actualizar dados' },
    exportData:     { keys: ['Ctrl+Shift+E'],       description: 'Exportar dados' },
    nextPage:       { keys: ['Ctrl+ArrowRight'],    description: 'Página seguinte' },
    prevPage:       { keys: ['Ctrl+ArrowLeft'],     description: 'Página anterior' },
    focusFilter:    { keys: ['Ctrl+F', 'Cmd+F'],   description: 'Focar filtro / busca' },
  },

  // ── FORMULÁRIOS ─────────────────────────────────────────────
  forms: {
    submit:         { keys: ['Ctrl+Enter', 'Cmd+Enter'], description: 'Submeter formulário' },
    reset:          { keys: ['Ctrl+Shift+R'],             description: 'Limpar formulário' },
    nextField:      { keys: ['Tab'],                      description: 'Próximo campo' },
    prevField:      { keys: ['Shift+Tab'],                description: 'Campo anterior' },
    nextStep:       { keys: ['Ctrl+ArrowRight'],          description: 'Próximo passo (multi-step)' },
    prevStep:       { keys: ['Ctrl+ArrowLeft'],           description: 'Passo anterior (multi-step)' },
  },

  // ── KANBAN ──────────────────────────────────────────────────
  kanban: {
    nextCard:       { keys: ['ArrowDown', 'j'],      description: 'Card seguinte na coluna' },
    prevCard:       { keys: ['ArrowUp', 'k'],        description: 'Card anterior na coluna' },
    nextColumn:     { keys: ['ArrowRight', 'l'],     description: 'Coluna seguinte' },
    prevColumn:     { keys: ['ArrowLeft', 'h'],      description: 'Coluna anterior' },
    moveCardRight:  { keys: ['Ctrl+ArrowRight'],     description: 'Mover card para coluna seguinte' },
    moveCardLeft:   { keys: ['Ctrl+ArrowLeft'],      description: 'Mover card para coluna anterior' },
    editCard:       { keys: ['Enter', 'E'],           description: 'Editar card' },
    deleteCard:     { keys: ['Delete', 'Backspace'],  description: 'Apagar card' },
    addCard:        { keys: ['N'],                    description: 'Novo card na coluna em foco' },
  },

  // ── FILE EXPLORER ───────────────────────────────────────────
  fileExplorer: {
    navigate:       { keys: ['ArrowUp', 'ArrowDown'], description: 'Navegar na lista' },
    open:           { keys: ['Enter'],                description: 'Abrir ficheiro/pasta' },
    back:           { keys: ['Alt+ArrowLeft', 'Backspace'], description: 'Pasta pai' },
    rename:         { keys: ['F2'],                   description: 'Renomear' },
    delete:         { keys: ['Delete'],               description: 'Apagar' },
    copy:           { keys: ['Ctrl+C', 'Cmd+C'],      description: 'Copiar' },
    cut:            { keys: ['Ctrl+X', 'Cmd+X'],      description: 'Cortar' },
    paste:          { keys: ['Ctrl+V', 'Cmd+V'],      description: 'Colar' },
    selectAll:      { keys: ['Ctrl+A', 'Cmd+A'],      description: 'Seleccionar tudo' },
    newFolder:      { keys: ['Ctrl+Shift+N'],          description: 'Nova pasta' },
    properties:     { keys: ['Alt+Enter'],             description: 'Propriedades' },
    contextMenu:    { keys: ['Shift+F10'],             description: 'Menu de contexto' },
  },

  // ── CALENDÁRIO ──────────────────────────────────────────────
  calendar: {
    nextDay:        { keys: ['ArrowRight'],            description: 'Dia seguinte' },
    prevDay:        { keys: ['ArrowLeft'],             description: 'Dia anterior' },
    nextWeek:       { keys: ['ArrowDown'],             description: 'Semana seguinte' },
    prevWeek:       { keys: ['ArrowUp'],               description: 'Semana anterior' },
    today:          { keys: ['T', 'Ctrl+Home'],        description: 'Hoje' },
    viewDay:        { keys: ['D'],                     description: 'Vista de dia' },
    viewWeek:       { keys: ['W'],                     description: 'Vista de semana' },
    viewMonth:      { keys: ['M'],                     description: 'Vista de mês' },
    newEvent:       { keys: ['N', 'Insert'],           description: 'Novo evento' },
    editEvent:      { keys: ['Enter', 'E'],            description: 'Editar evento' },
    deleteEvent:    { keys: ['Delete'],                description: 'Apagar evento' },
  },

  // ── CONFIGURAÇÕES ────────────────────────────────────────────
  meta: {
    remapEnabled:   true,   // permite o user redefinir atalhos
    disableEnabled: true,   // permite desactivar atalhos individuais
    showHints:      true,   // mostra hint de atalho nos tooltips
    conflictStrategy: 'warn', // 'warn' | 'override' | 'ignore'
  },

} satisfies ShortcutsConfigSchema;
```

### 4.3 Painel de Atalhos (componente `<ShortcutPanel />`)

Abre via `?` ou botão na UI. Lista todos os atalhos por categoria. Permite pesquisa por acção. Mostra atalho actual de cada acção.

---

## 5. navigation.config — Navegação entre Ecrãs

```typescript
// navigation.config.ts
export const NavigationConfig = {

  // ── Comportamento geral ─────────────────────────────────────
  behavior: {
    scrollRestoration: 'auto',          // restaura scroll ao voltar
    transitionType:    'fade',          // 'fade' | 'slide' | 'none'
    transitionDuration: 200,            // ms
    preserveScrollOnModalClose: true,   // scroll não salta ao fechar modal
    deepLinkEnabled: true,              // URLs reflectem estado do painel detalhe
    tabSyncEnabled:  true,              // sincroniza estado entre abas
  },

  // ── Breadcrumb automático ──────────────────────────────────
  breadcrumb: {
    auto:     true,       // gerado automaticamente a partir da rota
    maxItems: 4,          // itens antes de colapsar com '…'
    separator: '/',
    showHome: true,
  },

  // ── Sidebar de navegação ───────────────────────────────────
  sidebar: {
    defaultOpen:   true,
    collapsedWidth: '64px',
    expandedWidth:  '256px',
    persistState:   true,              // guarda estado em localStorage
    collapseOn:     ['md'],            // colapsa em tablets
    overlayOn:      ['sm'],            // overlay (não push) em mobile
    keyboardToggle: 'Ctrl+B',
  },

  // ── Tabs de navegação ─────────────────────────────────────
  tabs: {
    multipleOpenTabs: false,            // tabs de conteúdo (tipo IDE)
    maxTabs:          12,
    closeOnMiddleClick: true,
    reorderByDrag:    true,
  },

  // ── Detail mode — como o detalhe de um item abre ──────────
  detailMode: {
    default:    'drawer',               // 'drawer' | 'sidebar' | 'modal' | 'page'
    breakpoints: {
      sm:  'modal',                     // mobile → sempre modal
      md:  'drawer',                    // tablet → drawer
      lg:  'sidebar',                   // desktop → sidebar integrada
    },
    sidebar: {
      defaultWidth:   '40%',
      minWidth:       '320px',
      maxWidth:       '60%',
      resizable:      true,
      navigateBetween: true,            // setas para navegar entre items
    },
    modal: {
      defaultSize:    'lg',
      fullscreenOnMobile: true,
      confirmOnDirtyClose: true,
    },
    drawer: {
      side:           'right',
      defaultWidth:   '480px',
      swipeToClose:   true,
    },
  },

} satisfies NavigationConfigSchema;
```

---

## 6. Sistema Responsivo & Adaptativo

### Breakpoints

| Token | Valor | Contexto |
|---|---|---|
| `xs` | < 480px | Mobile pequeno |
| `sm` | 480–767px | Mobile |
| `md` | 768–1023px | Tablet |
| `lg` | 1024–1279px | Laptop |
| `xl` | 1280–1535px | Desktop |
| `2xl` | ≥ 1536px | Wide / monitor grande |
| `print` | — | Impressão |

### Regras de Adaptação por Contexto

| Componente | Mobile (sm) | Tablet (md) | Desktop (lg+) |
|---|---|---|---|
| Tabela | Card list com swipe | Colunas reduzidas + drawer filtros | Tabela completa + filtros header |
| Modal | Fullscreen | 90vw centrado | Tamanho fixo (sm/md/lg) |
| Sidebar nav | Bottom sheet / overlay | Overlay retrátil | Sidebar fixa |
| Navbar | Hamburger + drawer | Hamburger + overlay | Horizontal completa |
| Formulário multi-step | Steps em tabs colapsadas | Steps horizontais | Steps horizontais com preview |
| Detail panel | Modal fullscreen | Drawer lateral | Split view integrado |
| Kanban | Scroll horizontal | Colunas visíveis | Board completo |
| Gantt | Vista de semana apenas | Vista mês | Vista completa com zoom |

### Tabela adaptativa — comportamento obrigatório

```
Breakpoint lg+  → tabela completa, todas as colunas, filtros no header
Breakpoint md   → colunas com priority < 3 ocultam, filtros em Drawer
Breakpoint sm   → transforma em CardList, cada linha = card, swipe → acções
```

Cada coluna define `priority: 1–5`. Colunas de `priority > threshold` ocultam automaticamente conforme o ecrã. Nunca scroll horizontal no body da página.

---

## 7. Padrões UX/UI & Boas Práticas

### 7.1 Estados de Carregamento

**Regra de ouro:** mostrar loading indicator apenas quando não há dados para mostrar.

```
< 100ms  → nada (percebido como instantâneo)
100–300ms → indicador subtil (spin pequeno, sem deslocamento de layout)
> 300ms   → skeleton screen (espelha estrutura do conteúdo)
> 2s      → progress bar com mensagem explicativa
Upload / processo longo → progress determinado + tempo estimado
```

- Skeleton screens em vez de spinners sempre que a estrutura do conteúdo é conhecida
- Header e footer da tabela ficam visíveis durante loading (evita layout shift)
- Nunca bloquear UI inteira — usar loading localizado no componente

### 7.2 Optimistic Updates

Actualizar a UI imediatamente. Reverter se o servidor rejeitar.

```
1. Guardar estado anterior
2. Aplicar mudança imediatamente na UI
3. Chamar API em background
4. ✓ Sucesso → confirmar (nada a fazer visualmente)
5. ✗ Erro → reverter ao estado anterior + Toast de erro com opção Retry
```

Adequado para: likes, favoritos, toggles, reorder de lista, mover card kanban.
Não adequado para: criar entidades, pagamentos, apagar.

### 7.3 Estados de Erro

Cada componente deve tratar:

| Tipo | Como mostrar |
|---|---|
| Erro de campo (validação) | Mensagem inline abaixo do campo, border vermelha |
| Erro de form (submit) | Banner no topo do form + scroll para o campo |
| Erro de API (fetch) | Inline no componente com botão "Tentar novamente" |
| Erro crítico (página) | Error boundary com página de erro + opção de recarregar |
| Erro de rede | Toast persistente "Sem ligação" + retry automático |

**Error Boundaries** envolvem cada secção major. Uma falha num widget não quebra a página toda.

### 7.4 Feedback de Interacção

- Toda a acção do utilizador recebe feedback em < 100ms
- Acções destrutivas requerem confirmação (dialog, nunca tooltip)
- Acções irreversíveis mostram consequência clara ("Este ficheiro será apagado permanentemente")
- Toast de sucesso auto-dismiss após 3–5 segundos
- Toast de erro persiste até o user fechar ou a situação se resolver
- Botão de submit fica disabled durante processamento (evita double submit)

### 7.5 Micro-interacções

- Duração: 150–300ms para UI, 300–500ms para ênfase
- Easing: `ease-out` para entradas, `ease-in` para saídas
- Sempre envolver em `@media (prefers-reduced-motion: no-preference)`
- Nunca animar só por decoração — cada animação comunica estado ou direcção

### 7.6 Acessibilidade (WCAG 2.1 AA obrigatório)

- Contraste mínimo: 4.5:1 para texto normal, 3:1 para texto grande
- Focus ring visível em todos os elementos interactivos (nunca `outline: none` sem substituto)
- Todos os elementos interactivos acessíveis por teclado
- `aria-live` regions para conteúdo que muda dinamicamente
- Não transmitir informação apenas por cor
- Skip navigation links no início de cada página
- Landmarks semânticos: `<main>`, `<nav>`, `<aside>`, `<header>`, `<footer>`
- Screen reader: NVDA (Windows), VoiceOver (macOS/iOS), TalkBack (Android)

### 7.7 Performance

- Virtual scrolling para listas > 100 itens
- Debounce em campos de busca (300ms padrão)
- Throttle em eventos de scroll/resize
- Lazy loading de componentes pesados (Editor rico, Chart, Gantt)
- Memoization em células de tabela (evitar re-render em tabelas grandes)
- Skeleton screens para evitar Cumulative Layout Shift (CLS)

### 7.8 Formulários — Regras

- Validação on-blur (não on-change, evita feedback prematuro)
- Excepção: confirmação de password valida on-change após primeiro blur
- Mensagem de erro específica e accionável ("Email inválido" > "Campo inválido")
- Labels visíveis sempre (float labels ok, mas label não desaparece)
- Agrupar campos relacionados com `fieldset` + `legend`
- Autocompletar onde possível (address, name, email)
- Multi-step: indicar progresso, permitir voltar, guardar rascunho

### 7.9 Empty States

Três variantes distintas com copy diferente:

1. **Vazio genuíno** — dataset não tem registos. Ilustração + CTA principal "Criar X"
2. **Sem resultados** — filtros activos excluem tudo. Ícone de busca + "Limpar filtros"
3. **Erro de carga** — falha no fetch. Ícone de erro + "Tentar novamente"

Cada empty state é customizável: título, descrição, ilustração, label e acção do CTA.

---

## 8. Sistema de Drag & Drop

### Provider Central

```tsx
// React
<DndProvider config={dndConfig}>
  <App />
</DndProvider>

// Angular
@NgModule({
  providers: [DndService]
})

// Blazor
<CascadingDndContext>
  <App />
</CascadingDndContext>
```

### Configuração

```typescript
// dnd.config.ts
export const DndConfig = {
  engine:     '@dnd-kit',        // React/Angular: '@dnd-kit' | 'native'
  touchDelay:  150,              // ms antes de iniciar drag em touch
  keyboardStep: 10,              // px por tecla em modo teclado
  ghostOpacity: 0.7,
  dropIndicator: 'line',        // 'line' | 'highlight' | 'clone'
  animationDuration: 200,       // ms da animação de reorder
  cancelKey: 'Escape',
};
```

### Comportamentos por contexto

**Tabela — linhas**
- Handle (ícone `⠿`) na primeira coluna, oculto até hover
- Ghost = linha semi-transparente
- Drop indicator = linha horizontal entre rows
- Callback `onRowReorder(fromIndex, toIndex, item)`
- Multi-select drag: arrastar todas as seleccionadas juntas

**Tabela — colunas**
- Drag pelo header da coluna
- Preview da nova posição com highlight
- Callback `onColumnReorder(columns: Column[])`
- Persistir ordem em localStorage

**Kanban**
- Drag do card (área de conteúdo, não do handle)
- Drop indicator = espaço visual na coluna destino
- Crossing de coluna = animação de entrada/saída
- WIP limit bloqueado visualmente se atingido

**File Explorer**
- Drag de ficheiro → drop em pasta = mover
- Drag externo (do OS) → drop na zona = upload
- Drop em pasta fecha → abre automaticamente após 800ms (hover)

**Dashboard widgets**
- Grid snap durante drag
- Ghost com tamanho real do widget
- Resistência ao início de drag (8px threshold, evita cliques acidentais)

---

## 9. Sistema de Context Menu

```typescript
// Definição de um menu de contexto
interface ContextMenuItem {
  key:       string;
  label:     string;
  icon?:     IconName;
  shortcut?: string;              // ex: 'Ctrl+D'
  variant?:  'default' | 'danger';
  disabled?: boolean | ((item: any) => boolean);
  hidden?:   boolean | ((item: any) => boolean);
  action:    (item: any) => void;
  children?: ContextMenuItem[];  // sub-menu (máx 1 nível)
}
```

**Posicionamento:** abre na posição do cursor, ajustando-se automaticamente para não sair do viewport. Z-index via `--z-modal`.

**Fechar:** clique fora, scroll, Escape, ou ao activar um item.

**Gatilhos:** `oncontextmenu` (mouse direito), long press 500ms (mobile/touch), tecla `Shift+F10` ou `ContextMenu` no teclado.

---

## 10. Componentes — Documentação Detalhada

---

### 10.1 Button

**Necessidade:** elemento interactivo mais fundamental. Deve comunicar claramente a sua acção, estado e importância hierárquica.

**Implementação:** elemento `<button>` nativo (nunca `<div>` ou `<a>` para acções). Usa `type="button"` por padrão.

**Variantes:**
| Variante | Uso |
|---|---|
| `primary` | Acção principal da página (uma por secção) |
| `secondary` | Acção secundária / alternativa |
| `ghost` | Acção terciária, dentro de toolbars |
| `outline` | Acção neutra com borda |
| `danger` | Acção destrutiva |
| `link` | Parece link, comporta-se como botão |
| `icon` | Apenas ícone (requer `aria-label`) |

**Tamanhos:** `xs` `sm` `md` (default) `lg` `xl`

**Estados obrigatórios:** `default` `hover` `focus` `active` `disabled` `loading`

**Configurações:**
```tsx
<Button
  variant="primary"          // variante visual
  size="md"                  // tamanho
  loading={isSubmitting}     // mostra spinner, desactiva
  disabled={!isValid}        // desactiva sem loading
  icon={<PlusIcon />}        // ícone esquerdo
  iconRight={<ChevronIcon />}// ícone direito
  fullWidth={false}          // 100% da largura
  type="submit"              // 'button' | 'submit' | 'reset'
  onClick={handleClick}
  shortcut="Ctrl+Enter"      // mostra no tooltip
  aria-label="Criar item"
/>
```

**Comportamento:**
- Click activa acção e dá feedback visual (active state 100ms)
- `loading` bloqueia cliques adicionais (double submit prevention)
- `disabled` não recebe foco por teclado (usa `aria-disabled` quando necessário manter foco)
- `shortcut` prop mostra atalho no tooltip automaticamente

**Adaptação responsiva:** `fullWidth` automático em contextos mobile quando configurado no `NavigationConfig.forms`

**A11y:** `role="button"` implícito no `<button>`, `aria-busy={loading}`, `aria-disabled={disabled}`

---

### 10.2 Input / InputText

**Necessidade:** capturar texto do utilizador com validação, feedback de estado e contexto visual.

**Tipos suportados:** `text` `email` `url` `tel` `password` `search` `number`

**Configurações:**
```tsx
<Input
  type="email"
  label="Email"
  placeholder="nome@empresa.com"
  value={value}
  onChange={setValue}
  // Validação
  required
  minLength={3}
  maxLength={254}
  pattern={/^[^\s@]+@[^\s@]+\.[^\s@]+$/}
  validate={async (v) => await checkEmailExists(v)}  // async
  validateOn="blur"          // 'blur' | 'change' | 'submit'
  // UX
  prefix={<MailIcon />}      // ícone/texto antes do input
  suffix={<InfoIcon />}      // ícone/texto depois do input
  clearable                  // botão X para limpar
  showCount                  // contador de caracteres
  debounce={300}             // ms para debounce
  autoComplete="email"
  // Estado
  loading={isValidating}     // spinner de validação async
  error="Email já em uso"    // mensagem de erro externa (ex: API)
  hint="Utilizado para login"// texto de ajuda abaixo
  // Segurança (herda do security.config)
  sanitize                   // activa sanitização automática
  // Layout
  floatLabel                 // label flutua ao focar
  size="md"
  fullWidth
/>
```

**Estados visuais:**
- `default`: border `--color-border`
- `focus`: border `--color-primary`, shadow ring
- `filled`: border `--color-border-strong`
- `error`: border `--color-danger`, mensagem vermelha abaixo
- `warning`: border `--color-warning`
- `success`: border `--color-success`, ícone check
- `disabled`: opacity 0.5, cursor not-allowed
- `loading`: spinner no suffix, border pulsing

**Integração com formulários:**
- React: `react-hook-form` via `Controller`, suporte nativo a `ref`
- Angular: `ControlValueAccessor` implementado
- Blazor: binding via `@bind-Value`, validação via `DataAnnotations`

**Segurança:** respeita `security.config.inputLimits`, `sensitiveFields.autocompleteOff`, `sensitiveFields.maskInLogs`

---

### 10.3 Textarea

**Necessidade:** texto multiline com controlo de altura e contagem.

**Configurações:**
```tsx
<Textarea
  label="Descrição"
  rows={4}
  autoResize                 // cresce com o conteúdo
  maxRows={12}               // limite do autoResize
  showCount                  // "123 / 500"
  maxLength={500}            // herda do security.config se não definido
  resize="vertical"          // 'none' | 'vertical' | 'horizontal' | 'both'
/>
```

---

### 10.4 Select

**Necessidade:** escolha de um item de uma lista fechada.

**Configurações:**
```tsx
<Select
  label="País"
  options={countries}          // { value, label, icon?, group?, disabled? }
  value={selected}
  onChange={setSelected}
  placeholder="Seleccionar país"
  searchable                   // busca interna no dropdown
  clearable
  loading={isFetching}         // skeleton nas options
  loadOptions={fetchCountries} // async options
  groupBy="continent"          // agrupamento
  renderOption={(opt) => <Flag code={opt.value} />} // custom option
  virtualScroll                // para listas longas (> 50 items)
  maxHeight="280px"
/>
```

**Comportamento:**
- Abre para baixo por padrão, inverte se não couber no viewport
- Keyboard: `↓↑` navegar, `Enter` seleccionar, `Escape` fechar, caracteres → busca
- Fecha ao clicar fora ou ao pressionar `Escape` ou `Tab`
- `loadOptions` debounce de 300ms por padrão

---

### 10.5 MultiSelect

**Necessidade:** selecção de múltiplos itens com representação visual de cada selecção.

**Configurações:**
```tsx
<MultiSelect
  options={tags}
  value={selectedTags}
  onChange={setSelectedTags}
  maxSelections={10}
  chipVariant="filled"         // como os seleccionados aparecem
  showSelectAll
  filterSelected                // oculta seleccionados da lista
  groupBy="category"
/>
```

Os items seleccionados aparecem como Chips removíveis dentro do campo. O campo cresce em altura conforme necessário.

---

### 10.6 AutoComplete

**Necessidade:** input com sugestões em tempo real, locais ou remotas.

**Configurações:**
```tsx
<AutoComplete
  label="Utilizador"
  value={query}
  onSearch={async (q) => await fetchUsers(q)}
  onSelect={setUser}
  debounce={300}
  minChars={2}                  // mínimo de chars para activar busca
  loading={isSearching}
  renderSuggestion={(user) => <UserCard user={user} />}
  emptyMessage="Sem resultados"
  maxSuggestions={8}
  highlightMatch                // bold no texto que corresponde
  allowCustomValue              // aceita valor fora das sugestões
  forceSelect={false}           // obriga seleccionar da lista
/>
```

---

### 10.7 DatePicker / TimePicker / DateRangePicker

**Necessidade:** selecção de data/hora com navegação de calendário.

**Configurações:**
```tsx
<DatePicker
  label="Data de nascimento"
  value={date}
  onChange={setDate}
  min={new Date('1900-01-01')}
  max={new Date()}
  format="dd/MM/yyyy"
  locale="pt-PT"
  firstDayOfWeek={1}            // 0=Dom, 1=Seg
  disabledDates={[]}            // datas específicas desactivadas
  disabledDays={[0, 6]}         // 0=Dom, 6=Sáb
  showWeekNumbers
  inline={false}                // calendário sempre visível
  clearable
  yearRange={[1900, 2100]}
/>

<DateRangePicker
  value={[startDate, endDate]}
  onChange={([start, end]) => { ... }}
  presets={[
    { label: 'Últimos 7 dias', value: [subDays(7), today] },
    { label: 'Este mês', value: [startOfMonth, endOfMonth] },
  ]}
/>
```

---

### 10.8 FileUpload

**Necessidade:** upload de ficheiros com drag & drop, preview e progresso.

**Configurações:**
```tsx
<FileUpload
  label="Documentos"
  accept={SecurityConfig.fileUpload.allowedMimeTypes}
  maxSize={SecurityConfig.fileUpload.maxFileSizeBytes}
  maxFiles={5}
  multiple
  dragDrop
  preview                       // preview de imagens e PDFs
  showProgress
  chunked                       // upload em chunks para ficheiros grandes
  onUpload={async (files) => await uploadFiles(files)}
  onError={(err) => toast.error(err.message)}
  validateMime                  // valida magic bytes (herda do security.config)
  stripExif                     // remove metadados EXIF
/>
```

**Estados do ficheiro:** `idle` → `uploading` → `success` | `error`

**Segurança:** valida MIME real (magic bytes), não apenas extensão. Respeita `security.config.fileUpload`.

---

### 10.9 InputMask

**Necessidade:** input com formato forçado (NIF, IBAN, telefone, data).

**Configurações:**
```tsx
<InputMask
  label="NIF"
  mask="999 999 999"      // 9=dígito, a=letra, *=qualquer
  value={nif}
  onChange={setNif}
  unmask                  // value = '123456789' (sem máscara)
  autoSlot                // avança automaticamente ao preencher slot
/>
```

---

### 10.10 InputOTP

**Necessidade:** código de verificação com campos separados.

**Configurações:**
```tsx
<InputOTP
  length={6}
  value={otp}
  onChange={setOtp}
  onComplete={handleSubmit}  // chamado ao preencher o último dígito
  autoFocus
  type="numeric"            // 'numeric' | 'alphanumeric'
  mask                      // oculta dígitos como password
  pasteEnabled              // aceita colar código completo
/>
```

---

### 10.11 RichText Editor

**Necessidade:** edição de texto com formatação rich (bold, listas, links, imagens).

**Configurações:**
```tsx
<RichTextEditor
  value={html}
  onChange={setHtml}
  toolbar={['bold', 'italic', 'link', 'image', 'list', 'heading']}
  maxLength={SecurityConfig.inputLimits.richText.maxLength}
  sanitize={SecurityConfig.sanitization}   // sanitização ao guardar
  uploadImage={async (file) => await uploadImage(file)}
  height="300px"
  autoHeight
  readOnly={false}
  placeholder="Escreva aqui..."
/>
```

**Segurança:** sanitização via DOMPurify com whitelist do `security.config`. Sem `eval`, sem event handlers, sem `data:` URIs em imagens.

---

### 10.12 FormField

**Necessidade:** wrapper de campo com label, hint, erro e layout consistente.

```tsx
<FormField
  label="Email"
  required
  hint="Utilizado para login"
  error={errors.email?.message}
  htmlFor="email-input"
>
  <Input id="email-input" {...register('email')} />
</FormField>
```

**Comportamento:** label semântico, `aria-describedby` para hint e erro, `aria-invalid` quando error presente.

---

### 10.13 Form (Multi-step)

**Necessidade:** formulários complexos divididos em passos com navegação e validação por passo.

**Configurações:**
```tsx
<MultiStepForm
  steps={[
    { id: 'info',    label: 'Informação',  component: <StepInfo /> },
    { id: 'address', label: 'Morada',      component: <StepAddress /> },
    { id: 'review',  label: 'Revisão',     component: <StepReview /> },
  ]}
  onComplete={handleSubmit}
  validateOnNext                 // valida antes de avançar
  saveDraft                      // guarda rascunho no localStorage
  orientation="horizontal"       // 'horizontal' | 'vertical'
  showStepNumbers
  allowNonLinear={false}         // permite saltar passos
  stepIndicator="dots"           // 'dots' | 'numbers' | 'progress'
/>
```

---

### 10.14 Card

**Necessidade:** contentor de conteúdo delimitado, versátil.

**Configurações:**
```tsx
<Card
  variant="elevated"          // 'flat' | 'elevated' | 'outlined' | 'filled'
  padding="md"
  header={<CardHeader title="Título" subtitle="Sub" actions={[...]} />}
  footer={<CardFooter>...</CardFooter>}
  image={{ src, alt, position: 'top' }}  // posição: top | left | right
  clickable                   // adiciona hover + cursor pointer
  onClick={handleClick}
  selected                    // estado seleccionado (kanban, file grid)
  collapsible                 // toggle de colapso
  loading                     // skeleton interno
/>
```

---

### 10.15 Modal / Dialog

**Necessidade:** conteúdo focado que requer interacção antes de continuar.

**Configurações:**
```tsx
<Modal
  open={isOpen}
  onClose={handleClose}
  title="Confirmar acção"
  size="md"                   // 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'fullscreen'
  closeOnBackdrop={true}
  closeOnEscape={true}
  confirmOnDirtyClose={isDirty}  // pede confirmação se há alterações
  fullscreenOnMobile              // automático em sm
  footer={
    <>
      <Button variant="ghost" onClick={handleClose}>Cancelar</Button>
      <Button variant="primary" onClick={handleConfirm}>Confirmar</Button>
    </>
  }
  scrollBehavior="inside"       // 'inside' | 'outside'
  initialFocus="confirm-btn"    // qual elemento recebe foco ao abrir
  returnFocusTo={triggerRef}    // onde voltar o foco ao fechar
/>
```

**Comportamento:**
- Renderizado via Portal (fora da árvore DOM do componente pai)
- Focus trap dentro do modal (Tab/Shift+Tab não sai)
- `aria-modal="true"`, `role="dialog"`, `aria-labelledby`
- Scroll do body bloqueado enquanto modal aberto
- Stack de modais suportado (cada um na própria camada z-index)

---

### 10.16 Drawer / Sheet

**Necessidade:** painel lateral ou inferior que desliza por cima do conteúdo.

```tsx
<Drawer
  open={isOpen}
  onClose={handleClose}
  side="right"                 // 'top' | 'right' | 'bottom' | 'left'
  size="480px"                 // largura (side=left/right) ou altura (top/bottom)
  overlay                      // mostra backdrop
  overlayClose                 // fechar ao clicar no backdrop
  swipeToClose                 // swipe gesture no mobile
  push                         // modo push (empurra conteúdo, vs overlay)
  resizable                    // arraste na borda para redimensionar
  minSize="320px"
  maxSize="80vw"
  persistSize                  // guarda tamanho em localStorage
/>
```

---

### 10.17 Toast / Notification

**Necessidade:** feedback não-bloqueante de acções e eventos do sistema.

**Configurações:**
```tsx
// API imperativa (acessível de qualquer lugar)
toast.success('Guardado com sucesso',         { duration: 3000 });
toast.error('Falha ao guardar. Tente novamente.', { action: { label: 'Retry', onClick: retry } });
toast.warning('Sessão a expirar em 5 minutos');
toast.info('3 actualizações disponíveis',     { duration: 0 }); // persiste
toast.loading('A exportar...',                { id: 'export' });
toast.dismiss('export');

// Configuração global
<ToastProvider
  position="top-right"         // 'top-left|center|right' 'bottom-left|center|right'
  maxVisible={5}
  gap={8}
  containerStyle={{}}
/>
```

**Comportamento:**
- `duration: 3000` para success, `0` (persiste) para erro
- Hover pausa o auto-dismiss
- Swipe to dismiss em mobile
- `aria-live="polite"` para success/info, `aria-live="assertive"` para erros
- Stacking com limite de `maxVisible`, mais antigas saem primeiro

---

### 10.18 Alert / Banner

**Necessidade:** mensagem de estado contextual inline, dentro do layout.

```tsx
<Alert
  variant="error"             // 'info' | 'success' | 'warning' | 'error'
  title="Erro de validação"
  description="Corrija os campos assinalados."
  icon
  closable
  onClose={handleClose}
  action={{ label: 'Ver campos', onClick: scrollToError }}
/>
```

---

### 10.19 Tooltip

**Necessidade:** informação adicional não-crítica ao hover/focus de um elemento.

```tsx
<Tooltip
  content="Guardar (Ctrl+S)"
  placement="top"              // 'top|right|bottom|left' + '-start|-end'
  delay={300}                  // ms antes de aparecer
  offset={8}                   // distância do trigger
  arrow
  maxWidth={200}
  trigger="hover"              // 'hover' | 'focus' | 'click' | ['hover','focus']
  disabled={isMobile}          // não mostra em touch (informação deve estar visível)
>
  <Button icon={<SaveIcon />} aria-label="Guardar" />
</Tooltip>
```

**Regra importante:** tooltips não devem conter informação crítica (não acessível por touch). Informação crítica vai em labels ou hints visíveis.

---

### 10.20 Tabs

**Necessidade:** navegação entre painéis de conteúdo relacionados.

```tsx
<Tabs
  defaultTab="general"
  variant="line"               // 'line' | 'pill' | 'enclosed' | 'unstyled'
  orientation="horizontal"     // 'horizontal' | 'vertical'
  lazy                         // só renderiza tab ao activar
  keepMounted                  // mantém DOM de tabs inactivas
  onChange={setActiveTab}
  scrollable                   // scroll horizontal se não caber
>
  <Tab id="general" label="Geral" icon={<SettingsIcon />}>
    <GeneralSettings />
  </Tab>
  <Tab id="security" label="Segurança" badge={3}>
    <SecuritySettings />
  </Tab>
  <Tab id="billing" label="Faturação" disabled>
    <BillingSettings />
  </Tab>
</Tabs>
```

**Keyboard:** `←→` navega entre tabs, `Enter/Space` activa, `Home/End` primeiro/último.

---

### 10.21 Accordion

**Necessidade:** conteúdo colapsável organizado em painéis.

```tsx
<Accordion
  multiple={false}             // permite múltiplos abertos
  defaultOpen={['item-1']}
  variant="bordered"           // 'default' | 'bordered' | 'filled'
>
  <AccordionItem id="item-1" title="Questão 1" badge="Novo">
    Conteúdo do item 1
  </AccordionItem>
</Accordion>
```

---

### 10.22 Table / DataGrid

**Necessidade:** visualização e interacção com dados tabulares estruturados.

**Arquitectura interna:** motor headless (TanStack Table / Angular CDK / C# Blazor) + camada de apresentação separada.

**Configurações completas:**
```tsx
<DataTable
  data={rows}                  // dados
  columns={columns}            // definição de colunas
  totalRecords={total}         // para paginação server-side

  // ── Colunas ───────────────────────────────────────────────
  // Definição de coluna:
  // { key, label, width, minWidth, maxWidth,
  //   sortable, filterable, resizable, pinnable,
  //   priority,          // 1-5 (prioridade responsiva)
  //   type,              // 'text'|'number'|'date'|'badge'|'actions'|'custom'
  //   render,            // ReactNode custom
  //   align,             // 'left'|'center'|'right'
  //   frozen,            // 'left'|'right' (pin)
  //   hideBelow,         // breakpoint abaixo do qual oculta
  // }

  // ── Sorting ───────────────────────────────────────────────
  sortable
  defaultSort={{ key: 'name', direction: 'asc' }}
  onSort={handleSort}          // server-side sort
  multiSort                    // Ctrl+click para sort múltiplo

  // ── Filtros ───────────────────────────────────────────────
  filterable
  filterMode="column"          // 'global' | 'column' | 'panel' | 'all'
  filters={activeFilters}
  onFilterChange={handleFilter}
  filterDebounce={300}
  savedFilters                 // presets guardados

  // ── Paginação ─────────────────────────────────────────────
  pagination
  paginationMode="pages"       // 'pages' | 'infinite' | 'loadMore'
  pageSize={25}
  pageSizeOptions={[10,25,50,100]}
  onPageChange={handlePage}

  // ── Selecção ──────────────────────────────────────────────
  selectable
  selectionMode="multiple"     // 'single' | 'multiple'
  selectedRows={selected}
  onSelectionChange={setSelected}

  // ── Drag & Drop ───────────────────────────────────────────
  rowsDraggable
  columnsDraggable
  onRowReorder={handleReorder}
  onColumnReorder={handleColReorder}

  // ── Edição inline ─────────────────────────────────────────
  editMode="cell"              // 'cell' | 'row' | 'none'
  onCellEdit={handleEdit}
  onRowEdit={handleRowEdit}

  // ── Expansão ──────────────────────────────────────────────
  expandable
  renderExpanded={(row) => <RowDetail row={row} />}
  expandedRows={expandedIds}

  // ── Context menu ──────────────────────────────────────────
  contextMenu={rowContextMenu}

  // ── Detail panel ──────────────────────────────────────────
  detailMode="sidebar"         // herda do navigation.config ou override
  onRowClick={handleRowClick}
  onRowDoubleClick={handleRowDoubleClick}

  // ── Empty states ──────────────────────────────────────────
  emptyState={<CustomEmptyState />}
  emptySearchState={<SearchEmptyState />}
  errorState={<ErrorState onRetry={refetch} />}

  // ── Loading ───────────────────────────────────────────────
  loading={isFetching}
  loadingMode="skeleton"       // 'skeleton' | 'spinner' | 'overlay'
  skeletonRows={10}

  // ── Topo (toolbar) ────────────────────────────────────────
  title="Utilizadores"
  totalBadge                   // mostra "124 registos"
  actions={[
    { label: 'Criar', icon: <PlusIcon />, onClick: openCreate },
    { label: 'Exportar', icon: <ExportIcon />, onClick: exportData },
  ]}
  viewToggle                   // toggle table/grid/kanban
  bulkActions={[
    { label: 'Apagar', variant: 'danger', onClick: deleteSelected },
  ]}

  // ── Virtualização ─────────────────────────────────────────
  virtual                      // activar para > 100 linhas
  rowHeight={52}               // altura fixa para virtual scroll

  // ── Persistência ──────────────────────────────────────────
  stateKey="users-table"       // chave para persistência em localStorage
  persistColumns               // guardar visibilidade/ordem de colunas
  persistFilters               // guardar filtros activos
  persistPageSize
/>
```

**Comportamento keyboard (ver também shortcuts.config):**
- Foco na tabela: `↓↑←→` navega células, `Space` selecciona linha, `Enter` abre detalhe, `F2` edita célula, `Delete` apaga seleccionados, `Shift+F10` abre context menu

**Adaptação responsiva:**
- `lg+` — tabela completa
- `md` — colunas com `priority > 3` ocultam, filtros em Drawer
- `sm` — transforma em CardList, swipe → acções por linha

---

### 10.23 Navbar

**Necessidade:** navegação principal da aplicação com identidade visual, links e acções do utilizador.

**Configurações:**
```tsx
<Navbar
  logo={<Logo />}
  brand="MyApp"

  // Links
  items={[
    { label: 'Dashboard', href: '/', icon: <HomeIcon /> },
    { label: 'Utilizadores', href: '/users', badge: 3 },
    {
      label: 'Relatórios', icon: <ChartIcon />,
      children: [                          // dropdown
        { label: 'Vendas', href: '/reports/sales' },
        { label: 'Stocks', href: '/reports/stock' },
      ]
    },
  ]}

  // Comportamento
  sticky                       // fica no topo ao scroll
  transparent                  // transparente sobre hero
  blur                         // glass blur no sticky
  height="64px"

  // Acções (canto direito)
  actions={[
    <SearchButton />,
    <NotificationBell count={5} />,
    <UserMenu user={currentUser} />,
  ]}

  // Mobile
  mobileMenuType="drawer"      // 'drawer' | 'dropdown' | 'fullscreen'

  // Keyboard
  // ← → navega entre items, ↓ abre sub-menu, Escape fecha
/>
```

**Variantes:** `default` | `dark` | `transparent` | `floating` (com border-radius e margem)

**Responsivo:**
- `lg+` — horizontal completa
- `md` — hambúrguer + overlay
- `sm` — hambúrguer + drawer fullscreen

---

### 10.24 Sidebar (navegação lateral)

**Necessidade:** navegação hierárquica persistente em aplicações de dashboard.

```tsx
<Sidebar
  items={navItems}              // mesma estrutura da Navbar
  collapsed={isCollapsed}
  onToggle={setIsCollapsed}

  collapsedWidth="64px"
  expandedWidth="256px"

  // Modos
  variant="push"                // 'push' | 'overlay' | 'floating'

  // Grupos
  groups={[
    { label: 'Principal', items: mainItems },
    { label: 'Admin', items: adminItems, divider: true },
  ]}

  // Footer da sidebar
  footer={<UserProfile />}

  // Persistência
  persistState
  stateKey="sidebar-collapsed"
/>
```

**Keyboard:** `Ctrl+B` toggle, `↑↓` navegar items, `→` expandir grupo, `←` colapsar.

---

### 10.25 Footer

**Necessidade:** rodapé de página com links, créditos e chamada para acção.

**Variantes:** `simple` (apenas copyright) | `links` (colunas de links) | `full` (links + newsletter + redes sociais)

```tsx
<Footer
  variant="full"
  logo={<Logo />}
  description="Descrição da empresa."
  columns={[
    { title: 'Produto', links: [...] },
    { title: 'Empresa', links: [...] },
    { title: 'Suporte', links: [...] },
  ]}
  socials={[{ platform: 'twitter', href: '...' }]}
  newsletter={{ placeholder: 'Email', onSubmit: handleSubscribe }}
  copyright="© 2024 MyLib"
  legal={[
    { label: 'Privacidade', href: '/privacy' },
    { label: 'Termos', href: '/terms' },
  ]}
/>
```

---

### 10.26 Hero Section

**Necessidade:** secção de destaque no topo de uma landing page ou página de produto.

**Variantes:** `centered` | `split` (texto + imagem lado a lado) | `video` | `fullscreen`

```tsx
<HeroSection
  variant="split"
  eyebrow="Novo"
  title="O design system que faltava"
  subtitle="Componentes para React, Angular e Blazor com um único tema central."
  actions={[
    { label: 'Começar', href: '/docs', variant: 'primary' },
    { label: 'Ver demo', href: '/demo', variant: 'outline' },
  ]}
  media={{ type: 'image', src: '/hero.png', alt: 'Dashboard' }}
  background="gradient"        // 'none' | 'gradient' | 'pattern' | 'image' | 'video'
  height="100vh"
  animated                     // entrada com animação
/>
```

---

### 10.27 Kanban Board

**Necessidade:** gestão visual de fluxo de trabalho por colunas/estados.

```tsx
<KanbanBoard
  columns={[
    { id: 'todo',       label: 'Por fazer',  color: '#6B7280', wipLimit: 10 },
    { id: 'in-progress',label: 'Em progresso',color: '#3B82F6', wipLimit: 3 },
    { id: 'review',     label: 'Revisão',    color: '#F59E0B' },
    { id: 'done',       label: 'Concluído',  color: '#22C55E' },
  ]}
  cards={tasks}
  onCardMove={(cardId, fromCol, toCol, position) => updateTask(...)}
  onColumnReorder={handleColReorder}

  // Card template
  renderCard={(card) => (
    <KanbanCard
      title={card.title}
      priority={card.priority}
      assignee={card.assignee}
      dueDate={card.dueDate}
      labels={card.labels}
      progress={card.progress}
      badge={card.subtaskCount}
    />
  )}

  // Swimlanes
  swimlanes={[
    { id: 'team-a', label: 'Equipa A' },
    { id: 'team-b', label: 'Equipa B' },
  ]}
  swimlaneKey="teamId"

  // Filtros
  filters={activeFilters}
  groupBy="priority"           // agrupamento visual

  // DnD
  droppableColumns             // pode largar em coluna (não só entre cards)
  contextMenu={cardContextMenu}
/>
```

---

### 10.28 Calendar

**Necessidade:** visualização e gestão de eventos ao longo do tempo.

```tsx
<Calendar
  view="week"                  // 'day' | 'week' | 'month' | 'agenda'
  date={currentDate}
  events={events}
  onEventCreate={(start, end) => openCreateModal(start, end)}
  onEventMove={(event, newStart) => updateEvent(event.id, newStart)}
  onEventResize={(event, newEnd) => updateEvent(event.id, { end: newEnd })}
  onEventClick={(event) => openDetailDrawer(event)}

  // Configuração de tempo
  startHour={7}
  endHour={22}
  slotDuration={30}            // minutos por slot
  firstDayOfWeek={1}           // 1=Segunda

  // Visual
  colorBy="category"           // campo para cor do evento
  categoryColors={{ work: '#3B82F6', personal: '#22C55E' }}
  showWeekends={true}
  showWeekNumbers={false}

  // Recursos (multi-resource view)
  resources={[
    { id: 'room-a', label: 'Sala A' },
    { id: 'room-b', label: 'Sala B' },
  ]}
  resourceKey="roomId"

  // Mini calendário (lateral)
  showMiniCalendar
  locale="pt-PT"
  timezone="Europe/Lisbon"
/>
```

---

### 10.29 Gantt / Timeline

**Necessidade:** visualização de tarefas e marcos ao longo de uma linha temporal com dependências.

```tsx
<GanttChart
  tasks={[
    {
      id: '1', name: 'Fase 1',
      start: '2024-01-01', end: '2024-01-31',
      progress: 60,
      children: [
        { id: '1.1', name: 'Tarefa A', start: '2024-01-01', end: '2024-01-15' },
      ]
    },
    { id: '2', name: 'Marco X', start: '2024-02-01', end: '2024-02-01', type: 'milestone' },
  ]}
  dependencies={[
    { fromId: '1', toId: '2', type: 'finish-to-start' },
  ]}

  // Vista
  scale="week"                 // 'day' | 'week' | 'month' | 'quarter' | 'year'
  zoom={1}                     // 0.5–2
  showToday
  showBaseline                 // linha de base para comparação

  // Tabela lateral (esquerda)
  tableColumns={[
    { key: 'name', label: 'Tarefa', width: 200 },
    { key: 'progress', label: '%', width: 60 },
    { key: 'assignee', label: 'Responsável', width: 120 },
  ]}

  // Interacção
  draggable                    // arrastar taskbar = mover datas
  resizable                    // arrastar bordo = alterar duração
  onTaskChange={(task) => updateTask(task)}
  contextMenu={taskContextMenu}

  // Exportação
  onExportPDF={handleExport}
/>
```

---

### 10.30 File Explorer

**Necessidade:** navegação e gestão de ficheiros e pastas numa interface familiar.

```tsx
<FileExplorer
  rootPath="/"
  onFetch={async (path) => await fetchDirectory(path)}
  onAction={async (action, items) => await handleFileAction(action, items)}

  // Vistas
  defaultView="list"           // 'list' | 'grid' | 'details'
  viewToggle

  // Selecção
  selectable
  multiSelect

  // Funcionalidades
  dragAndDrop
  uploadOnDrop
  previewPanel                 // painel direito com preview
  searchable

  // Context menu (herda configuração global)
  contextMenu={fileContextMenu}

  // Segurança
  allowedExtensions={SecurityConfig.fileUpload.allowedMimeTypes}
  maxUploadSize={SecurityConfig.fileUpload.maxFileSizeBytes}
/>
```

---

### 10.31 Pagination

**Necessidade:** navegação entre páginas de dados.

```tsx
<Pagination
  total={500}
  page={currentPage}
  pageSize={25}
  pageSizeOptions={[10, 25, 50, 100]}
  onChange={({ page, pageSize }) => fetch(page, pageSize)}
  showTotal={(total) => `${total} registos`}
  showSizeChanger
  showQuickJumper                // input para ir a página específica
  compact={isMobile}
  siblings={1}                   // páginas à volta da actual
  boundaries={1}                 // páginas nas extremidades
/>
```

---

### 10.32 Stepper / Steps

**Necessidade:** indicador visual de progresso em processos multi-passo.

```tsx
<Stepper
  steps={steps}
  current={currentStep}
  onChange={setCurrentStep}      // para non-linear
  orientation="horizontal"
  variant="numbered"             // 'numbered' | 'icon' | 'dot'
  allowNonLinear={false}         // só avança se passo anterior completo
  showConnector
  completedIcon={<CheckIcon />}
/>
```

---

### 10.33 Avatar / AvatarGroup

**Necessidade:** representação visual de um utilizador ou entidade.

```tsx
<Avatar
  src="/user.jpg"
  alt="João Silva"
  fallback="JS"                  // iniciais se imagem falhar
  size="md"                      // 'xs'|'sm'|'md'|'lg'|'xl'
  shape="circle"                 // 'circle' | 'square'
  status="online"                // 'online'|'away'|'busy'|'offline'
  badge={<BadgeIcon />}
/>

<AvatarGroup
  items={users}
  max={5}
  size="sm"
  spacing="-8px"
  tooltip                        // mostra nome ao hover do overflow
/>
```

---

### 10.34 Badge / Tag / Chip

**Necessidade:** labels de estado, categorias e filtros seleccionáveis.

```tsx
// Badge — informativo, não interactivo
<Badge variant="success" size="sm">Activo</Badge>
<Badge variant="danger" dot />   // apenas ponto colorido

// Tag — label de categoria
<Tag color="blue" closable onClose={removeTag}>React</Tag>

// Chip — seleccionável (input de filtros)
<Chip selected={isSelected} onClick={toggleFilter} icon={<FilterIcon />}>
  Admin
</Chip>
```

---

### 10.35 Skeleton

**Necessidade:** placeholder durante carregamento que espelha a estrutura do conteúdo.

```tsx
<Skeleton variant="text" width="60%" />
<Skeleton variant="rect" width="100%" height={200} borderRadius={8} />
<Skeleton variant="circle" size={48} />

// Compostos
<SkeletonCard />               // skeleton de Card completo
<SkeletonTableRow columns={5} />
<SkeletonList items={8} />
```

**Regra:** usar skeleton quando se conhece a estrutura do conteúdo. Usar spinner quando o conteúdo é imprevisível.

---

### 10.36 Progress / ProgressSpinner

**Necessidade:** indicador visual de progresso de uma operação.

```tsx
// Barra
<ProgressBar
  value={75}                   // 0-100
  max={100}
  variant="primary"
  size="md"
  label="75%"
  showLabel
  striped
  animated                     // stripes animadas (indeterminate)
  indeterminate={!hasValue}
/>

// Circular
<ProgressSpinner
  value={75}
  size={64}
  strokeWidth={4}
  label="Carregando..."
  showValue
/>
```

---

### 10.37 Breadcrumb

**Necessidade:** mostrar localização actual na hierarquia de navegação.

```tsx
<Breadcrumb
  items={[
    { label: 'Início', href: '/' },
    { label: 'Utilizadores', href: '/users' },
    { label: 'João Silva' },      // item actual sem href
  ]}
  separator="/"                  // '/' | '>' | ReactNode
  maxItems={4}                   // colapsa com '…' se mais
  expandable                     // clique em '…' expande
/>
```

Pode ser gerado automaticamente pelo `navigation.config.breadcrumb.auto`.

---

### 10.38 Empty State

**Necessidade:** comunicar de forma positiva e accionável quando não há conteúdo.

```tsx
<EmptyState
  variant="no-data"              // 'no-data' | 'no-results' | 'error' | 'offline' | 'custom'
  title="Ainda não há utilizadores"
  description="Crie o primeiro utilizador para começar."
  illustration={<UsersIllustration />}  // ou string para preset
  action={{ label: 'Criar utilizador', onClick: openCreate }}
  secondaryAction={{ label: 'Importar CSV', onClick: openImport }}
/>
```

---

### 10.39 Confirmation Dialog

**Necessidade:** pedir confirmação antes de acções destrutivas ou irreversíveis.

```tsx
// API imperativa
const confirmed = await confirm({
  title:       'Apagar utilizador?',
  description: 'Esta acção é irreversível. O utilizador perderá acesso imediatamente.',
  confirmLabel: 'Apagar',
  cancelLabel:  'Cancelar',
  variant:      'danger',
  requireText:  'APAGAR',   // user tem de escrever para confirmar
});
```

---

### 10.40 Context Menu (componente isolado)

```tsx
<ContextMenu
  trigger={<TableRow />}
  items={[
    { key: 'edit',     label: 'Editar',       icon: <EditIcon />,   shortcut: 'E' },
    { key: 'duplicate',label: 'Duplicar',     icon: <CopyIcon /> },
    { type: 'separator' },
    { key: 'delete',   label: 'Apagar',       icon: <TrashIcon />,  variant: 'danger', shortcut: 'Del' },
  ]}
  onAction={(key, item) => handleContextAction(key, item)}
  contextMenuFor={(item) => filterMenuByPermissions(item)}  // dinâmico
/>
```

---

### 10.41 Sections de Página (Organisms)

Blocos pré-montados para landing pages e sites institucionais. Todos consomem tokens do tema — alternar para glassmorphism reflecte imediatamente em todos.

| Componente | Props principais |
|---|---|
| `<FeaturesSection>` | `variant`, `columns`, `features[]` (icon, title, description) |
| `<PricingTable>` | `plans[]`, `billingToggle`, `currency`, `highlightedPlan` |
| `<TestimonialsSection>` | `testimonials[]`, `variant` (grid, carousel, masonry) |
| `<CTASection>` | `title`, `description`, `actions[]`, `background` |
| `<StatsSection>` | `stats[]` (value, label, icon, trend), `animated` (count-up) |
| `<TeamGrid>` | `members[]` (photo, name, role, socials), `columns` |
| `<FAQSection>` | `items[]`, `variant` (accordion, grid), `searchable` |
| `<BlogGrid>` | `posts[]`, `columns`, `showPagination` |
| `<GalleryGrid>` | `items[]`, `columns`, `lightbox`, `masonry` |
| `<CookieBanner>` | `onAccept`, `onReject`, `position` (bottom/top), `categories[]` |
| `<AnnouncementBar>` | `message`, `action`, `dismissible`, `variant` |

---

### 10.42 Layout — Container, Grid, Stack

```tsx
// Container — largura máxima centrada
<Container size="xl" padding="md">...</Container>

// Grid — sistema de 12 colunas
<Grid columns={12} gap={4}>
  <GridItem span={8} spanMd={12}>Conteúdo principal</GridItem>
  <GridItem span={4} spanMd={12}>Sidebar</GridItem>
</Grid>

// Stack — layout linear com gap
<Stack direction="vertical" gap={4} align="stretch">
  ...
</Stack>
<Stack direction="horizontal" gap={2} wrap>
  ...
</Stack>

// Split View — lista + detalhe
<SplitView
  list={<DataTable ... detailMode="embedded" />}
  detail={<ItemDetail item={selectedItem} />}
  showDetail={!!selectedItem}
  splitRatio={[60, 40]}        // % lista / detalhe
  collapseBelow="lg"           // em md e sm volta a full-width
/>
```

---

## 11. Estratégia de Testes

### Por Framework

| Framework | Unitário | Integração | E2E |
|---|---|---|---|
| React | Vitest + RTL | Vitest + RTL + MSW | Playwright |
| Angular | Jest / Karma + Jasmine | Angular TestBed | Playwright |
| Blazor | bUnit + xUnit | bUnit + Moq | Playwright |

### Cobertura mínima obrigatória por componente

- [ ] Renderiza sem props opcionais (smoke test)
- [ ] Todos os estados visuais (default, hover, focus, error, disabled, loading)
- [ ] Navegação por teclado completa
- [ ] ARIA attributes correctos em cada estado
- [ ] Validação de inputs (sucesso e erro)
- [ ] Callbacks chamados com os parâmetros correctos
- [ ] Comportamento responsive (snapshot em 3 breakpoints)
- [ ] Tema: tokens aplicados correctamente (visual regression via Chromatic)

### Testes de segurança

- Inputs: XSS não executa após sanitização
- FileUpload: rejeita MIME types não permitidos
- FileUpload: rejeita ficheiros acima do maxSize
- RichText: HTML malicioso é sanitizado

### Playwright — Testes E2E partilhados

```typescript
// Exemplos de testes cross-framework
test('tabela — navegar com teclado', async ({ page }) => {
  await page.goto('/table-demo');
  await page.keyboard.press('Tab');          // foca na tabela
  await page.keyboard.press('ArrowDown');    // desce para linha 1
  await page.keyboard.press('Space');        // selecciona linha
  await expect(page.locator('[data-selected]')).toBeVisible();
});

test('formulário — submit com Ctrl+Enter', async ({ page }) => {
  await page.fill('[name=email]', 'test@example.com');
  await page.keyboard.press('Control+Enter');
  await expect(page.locator('.toast-success')).toBeVisible();
});
```

---

## 12. Estrutura do Monorepo

```
mylib/
├── packages/
│   ├── tokens/
│   │   ├── src/tokens.json          # fonte W3C DTCG
│   │   ├── src/themes/              # glass.json, dark.json, neu.json
│   │   └── build/                   # CSS vars, SCSS, TS, C# consts
│   ├── core/
│   │   ├── src/validators/
│   │   ├── src/formatters/
│   │   └── src/utils/
│   ├── react/
│   │   ├── src/components/
│   │   ├── src/hooks/
│   │   ├── src/providers/           # ThemeProvider, DndProvider, ToastProvider
│   │   └── src/index.ts
│   ├── angular/
│   │   ├── src/components/
│   │   ├── src/services/            # ThemeService, DndService, ToastService
│   │   ├── src/directives/
│   │   └── src/public-api.ts
│   └── blazor/
│       ├── Components/
│       │   ├── Button/
│       │   │   ├── Button.razor
│       │   │   ├── Button.razor.css
│       │   │   └── Button.razor.cs
│       │   └── ...
│       ├── Services/
│       │   ├── ThemeService.cs
│       │   └── ToastService.cs
│       ├── wwwroot/
│       │   ├── theme.css            # tokens como CSS vars
│       │   └── mylib.js             # interop JS mínimo
│       └── MyLib.Blazor.csproj
├── apps/
│   ├── storybook/
│   ├── docs/                        # site de documentação
│   ├── demo-react/
│   ├── demo-angular/
│   └── demo-blazor/
├── config/
│   ├── security.config.ts
│   ├── shortcuts.config.ts
│   ├── navigation.config.ts
│   └── dnd.config.ts
├── tools/
│   └── token-builder/               # Style Dictionary setup
├── .changeset/
├── turbo.json
├── pnpm-workspace.yaml
└── package.json
```

---

## 13. Roadmap de Implementação

| Fase | Conteúdo | Entregável |
|---|---|---|
| **1** | Tokens + Style Dictionary + Presets de tema | `@mylib/tokens` v1.0 |
| **2** | security.config + shortcuts.config + navigation.config | Ficheiros de configuração + tipos |
| **3** | React Atoms (Button, Input, Select, Badge, Avatar, Tooltip, Spinner, Skeleton) | `@mylib/react` v0.1 |
| **4** | React Molecules (Card, Modal, Drawer, Toast, Tabs, Accordion, DatePicker, FileUpload) | `@mylib/react` v0.2 |
| **5** | React DataTable completa (sort, filter, pagination, DnD, virtual, responsive) | `@mylib/react` v0.3 |
| **6** | React Organisms (Navbar, Sidebar, Footer, Hero, Sections) | `@mylib/react` v0.4 |
| **7** | React Avançados (Kanban, Calendar, Gantt, FileExplorer) | `@mylib/react` v0.5 |
| **8** | React estável + Storybook + Chromatic + Playwright | `@mylib/react` v1.0 |
| **9** | Angular — port completo usando os mesmos tokens e config | `@mylib/angular` v1.0 |
| **10** | Blazor — RCL com todos os componentes em Razor + C# | `MyLib.Blazor` v1.0 |
| **11** | Documentação, site de docs, CLI de scaffold, migrações | Ecossistema completo |

---

---

## 14. Componentes Adicionais — Documentação Detalhada (continuação)

---

### 14.1 Popover

**Necessidade:** painel flutuante ancorado a um elemento, mais rico que um Tooltip — pode conter formulários, listas ou acções.

**Diferença do Tooltip:** o Popover contém conteúdo interactivo e persiste ao mover o rato; o Tooltip é informativo e fecha ao mover.

```tsx
<Popover
  trigger={<Button>Filtros avançados</Button>}
  placement="bottom-start"        // 'top|right|bottom|left' + '-start|-end'
  offset={8}
  triggerOn="click"               // 'click' | 'hover' | 'focus'
  closeOnOutsideClick
  closeOnEscape
  arrow
  maxWidth={320}
  title="Filtros"
  footer={
    <>
      <Button variant="ghost" size="sm">Limpar</Button>
      <Button variant="primary" size="sm">Aplicar</Button>
    </>
  }
>
  <FilterForm />
</Popover>
```

**A11y:** `role="dialog"` quando interactivo, focus trap interno, `aria-label` obrigatório.

**Posicionamento:** usa Floating UI / Popper. Reposiciona automaticamente se não couber no viewport. Z-index via `--z-modal`.

---

### 14.2 Dropdown Menu

**Necessidade:** menu de acções ancorado a um botão, sem contexto de right-click.

```tsx
<DropdownMenu
  trigger={<Button icon={<MoreVertIcon />} aria-label="Mais opções" />}
  items={[
    { key: 'edit',      label: 'Editar',     icon: <EditIcon /> },
    { key: 'duplicate', label: 'Duplicar',   icon: <CopyIcon /> },
    { type: 'separator' },
    {
      key: 'export', label: 'Exportar como',
      children: [
        { key: 'csv',  label: 'CSV' },
        { key: 'xlsx', label: 'Excel' },
        { key: 'pdf',  label: 'PDF' },
      ]
    },
    { type: 'separator' },
    { key: 'delete', label: 'Apagar', icon: <TrashIcon />, variant: 'danger' },
  ]}
  onAction={(key) => handleAction(key)}
  placement="bottom-end"
  closeOnSelect={true}
/>
```

**Keyboard:** `↓↑` navega, `Enter/Space` activa, `→` abre sub-menu, `←/Escape` fecha.

---

### 14.3 Split Button

**Necessidade:** botão com acção principal + dropdown de acções alternativas.

```tsx
<SplitButton
  label="Guardar"
  onClick={handleSave}
  variant="primary"
  menuItems={[
    { key: 'save-draft', label: 'Guardar rascunho' },
    { key: 'save-publish', label: 'Guardar e publicar' },
  ]}
  onMenuAction={(key) => handleMenuAction(key)}
/>
```

---

### 14.4 Toolbar

**Necessidade:** barra de acções agrupadas, tipicamente no topo de uma secção ou editor.

```tsx
<Toolbar
  left={[
    <ToolbarButton icon={<BoldIcon />}    shortcut="Ctrl+B" tooltip="Bold" />,
    <ToolbarButton icon={<ItalicIcon />}  shortcut="Ctrl+I" tooltip="Itálico" />,
    <ToolbarSeparator />,
    <ToolbarButton icon={<LinkIcon />}    tooltip="Inserir link" />,
  ]}
  right={[
    <ToolbarButton icon={<UndoIcon />}    shortcut="Ctrl+Z" tooltip="Desfazer" />,
    <ToolbarButton icon={<RedoIcon />}    shortcut="Ctrl+Y" tooltip="Refazer" />,
  ]}
  compact={isMobile}
  overflow="dropdown"          // itens que não cabem vão para dropdown
/>
```

---

### 14.5 Menubar / MegaMenu

**Necessidade:** navegação horizontal com sub-menus, tipo aplicação desktop.

```tsx
<Menubar
  items={[
    {
      label: 'Ficheiro',
      items: [
        { label: 'Novo',      shortcut: 'Ctrl+N', command: newFile },
        { label: 'Abrir',     shortcut: 'Ctrl+O', command: openFile },
        { separator: true },
        { label: 'Guardar',   shortcut: 'Ctrl+S', command: saveFile },
        { label: 'Exportar',  items: [
            { label: 'PDF',  command: exportPDF },
            { label: 'CSV',  command: exportCSV },
        ]},
      ]
    },
    { label: 'Editar',  items: [...] },
    { label: 'Ver',     items: [...] },
  ]}
/>

<MegaMenu
  items={[
    {
      label: 'Produtos',
      columns: [
        {
          label: 'Categoria A',
          items: [{ label: 'Item 1', href: '...', icon: <Icon /> }]
        },
        {
          label: 'Categoria B',
          items: [...]
        }
      ],
      footer: <PromoCard />,        // conteúdo livre no rodapé do mega menu
    },
  ]}
  orientation="horizontal"
/>
```

---

### 14.6 PanelMenu / TieredMenu / SpeedDial / Dock

```tsx
// PanelMenu — accordion de navegação vertical
<PanelMenu
  items={hierarchicalNavItems}
  multiple={false}              // só um aberto de cada vez
  expandedKeys={expandedKeys}
  onExpandChange={setExpanded}
/>

// TieredMenu — menu hierárquico com sub-menus em camadas
<TieredMenu
  items={tieredItems}
  popup                         // aparecer como popup ao trigger
  ref={menuRef}
/>

// SpeedDial — FAB com acções expandíveis
<SpeedDial
  actions={[
    { icon: <PlusIcon />, label: 'Criar', action: openCreate },
    { icon: <UploadIcon />, label: 'Importar', action: openImport },
    { icon: <FilterIcon />, label: 'Filtros', action: openFilters },
  ]}
  direction="up"               // 'up' | 'down' | 'left' | 'right'
  position="bottom-right"      // fixo no ecrã
  transitionDuration={150}
/>

// Dock — barra de acções estilo macOS
<Dock
  items={dockItems}
  position="bottom"
  magnification={1.5}          // efeito de ampliação ao hover
  itemSize={48}
/>
```

---

### 14.7 Tree / TreeTable

**Necessidade:** dados hierárquicos (ficheiros, categorias, org chart).

```tsx
<Tree
  nodes={[
    {
      key: '0', label: 'Documentos', icon: <FolderIcon />,
      children: [
        { key: '0-0', label: 'Relatório.pdf', icon: <PdfIcon />, leaf: true },
        { key: '0-1', label: 'Proposta.docx', icon: <DocIcon />, leaf: true },
      ]
    },
  ]}
  expandedKeys={expanded}
  selectedKeys={selected}
  selectionMode="multiple"      // 'single' | 'multiple' | 'checkbox'
  onExpand={setExpanded}
  onSelect={setSelected}
  filter                        // busca na árvore
  filterMode="strict"           // 'strict' | 'lenient'
  loadChildren={async (node) => await fetchChildren(node.key)}  // lazy loading
  dragDrop                      // reorder por drag
  contextMenu={nodeContextMenu}
/>

<TreeTable
  nodes={hierarchicalData}
  columns={columns}
  expandedKeys={expanded}
  selectionMode="checkbox"
  paginator
  rows={10}
  lazy
  onExpand={loadChildren}
/>
```

---

### 14.8 OrgChart

**Necessidade:** estrutura organizacional visual com hierarquia de nós.

```tsx
<OrgChart
  nodes={orgNodes}             // { key, label, data, children }
  renderNode={(node) => (
    <OrgChartCard
      name={node.data.name}
      title={node.data.title}
      photo={node.data.photo}
    />
  )}
  layout="vertical"            // 'vertical' | 'horizontal'
  collapsible
  onNodeClick={handleNodeClick}
  contextMenu={nodeContextMenu}
/>
```

---

### 14.9 DataView / PickList / OrderList

```tsx
// DataView — toggle automático entre lista e grid de cards
<DataView
  data={products}
  layout="grid"                // 'list' | 'grid'
  layoutToggle
  paginator
  rows={12}
  renderItem={(item, layout) =>
    layout === 'grid' ? <ProductCard item={item} /> : <ProductRow item={item} />
  }
  filters={filters}
  sortField="name"
  sortOrder={1}
  emptyMessage="Sem produtos"
/>

// PickList — transferência entre duas listas
<PickList
  source={available}
  target={selected}
  sourceHeader="Disponíveis"
  targetHeader="Seleccionados"
  itemTemplate={(item) => <span>{item.name}</span>}
  onChange={({ source, target }) => { setAvailable(source); setSelected(target); }}
  filter
  filterBy="name"
  dragDrop
/>

// OrderList — lista reordenável com botões de ordem
<OrderList
  value={items}
  onChange={setItems}
  itemTemplate={(item) => <span>{item.name}</span>}
  header="Ordenar itens"
  dragDrop
/>
```

---

### 14.10 VirtualScroller

**Necessidade:** renderizar apenas os itens visíveis de listas muito longas (> 1000 itens).

```tsx
<VirtualScroller
  items={allItems}             // array com todos os items (pode ter milhares)
  itemSize={52}                // altura em px de cada item (fixo ou dinâmico)
  height="400px"
  renderItem={(item, index) => <ListItem item={item} />}
  loading={isLoading}
  loadingTemplate={<SkeletonRow />}
  numToleratedItems={3}        // items fora do viewport a manter no DOM
  delay={0}                    // debounce do scroll
  lazy                         // carregar mais ao chegar ao fim
  onLazyLoad={({ first, last }) => fetchRange(first, last)}
/>
```

---

### 14.11 Slider / RangeSlider / Knob

```tsx
// Slider linear
<Slider
  value={volume}
  onChange={setVolume}
  min={0} max={100} step={1}
  orientation="horizontal"     // 'horizontal' | 'vertical'
  showValue
  marks={[{ value: 0, label: '0' }, { value: 50, label: '50' }, { value: 100, label: '100' }]}
/>

// Range Slider (dois handles)
<RangeSlider
  value={[priceMin, priceMax]}
  onChange={([min, max]) => { setPriceMin(min); setPriceMax(max); }}
  min={0} max={1000}
  formatValue={(v) => `€${v}`}
/>

// Knob — dial circular
<Knob
  value={level}
  onChange={setLevel}
  min={0} max={100}
  size={80}
  strokeWidth={8}
  valueTemplate="{value}%"
  showValue
/>
```

---

### 14.12 ColorPicker

**Necessidade:** selecção de cor com paleta, gradiente e input HEX/RGB/HSL.

```tsx
<ColorPicker
  value={color}                // HEX string
  onChange={setColor}
  format="hex"                 // 'hex' | 'rgb' | 'hsl'
  inline={false}               // picker sempre visível
  palette={brandColors}        // swatches pré-definidos
  showInput                    // campo de texto editável
  showAlpha                    // canal alpha
  disabled={false}
/>
```

---

### 14.13 Rating

**Necessidade:** input ou display de classificação por estrelas.

```tsx
<Rating
  value={4}
  onChange={setRating}
  max={5}
  size="md"
  icon={<StarIcon />}
  emptyIcon={<StarOutlineIcon />}
  halfStar                     // permite meias estrelas
  readOnly={false}
  cancel                       // ícone para limpar (voltar a 0)
  tooltip                      // tooltip com label por valor
  labels={['Péssimo', 'Mau', 'Razoável', 'Bom', 'Excelente']}
/>
```

---

### 14.14 InputNumber

**Necessidade:** input numérico com incremento/decremento, formatação e limites.

```tsx
<InputNumber
  value={quantity}
  onChange={setQuantity}
  min={1} max={999} step={1}
  showButtons                  // botões + e -
  buttonLayout="stacked"       // 'stacked' | 'horizontal'
  format                       // formata número (locale)
  locale="pt-PT"
  currency="EUR"               // modo moeda
  mode="decimal"               // 'decimal' | 'currency'
  minFractionDigits={2}
  maxFractionDigits={2}
  prefix="€ "
  suffix=" kg"
  useGrouping                  // separador de milhares
/>
```

---

### 14.15 InputTags

**Necessidade:** entrada de múltiplos valores como chips/tags num único campo.

```tsx
<InputTags
  value={tags}
  onChange={setTags}
  placeholder="Adicionar tag..."
  separator={[',', 'Enter']}   // caracteres que criam nova tag
  max={10}
  allowDuplicates={false}
  validate={(tag) => tag.length >= 2 || 'Tag demasiado curta'}
  suggestions={availableTags}  // autocomplete de sugestões
  removable
  draggable                    // reordenar tags por drag
/>
```

---

### 14.16 Inplace Editing

**Necessidade:** editar conteúdo directamente no seu lugar, sem modal ou formulário separado.

```tsx
<Inplace
  display={<span>{description}</span>}
  editor={
    <Textarea
      value={description}
      onChange={setDescription}
      autoResize
    />
  }
  onConfirm={() => saveDescription(description)}
  onCancel={() => setDescription(original)}
  closable
  active={isEditing}
  onToggle={setIsEditing}
/>
```

---

### 14.17 Chart (Integração Chart.js)

**Necessidade:** visualização de dados com múltiplos tipos de gráfico.

```tsx
<Chart
  type="bar"                   // 'bar'|'line'|'pie'|'doughnut'|'radar'|'polarArea'|'bubble'|'scatter'
  data={chartData}             // formato Chart.js DataSet
  options={chartOptions}       // opções Chart.js
  height="300px"
  responsive
  plugins={[annotationPlugin]}
  // O tema injeta automaticamente as cores do token system:
  // --color-primary, --color-secondary, etc., aplicados via
  // plugin de tema do Chart.js
  themeAware                   // sincroniza cores com o tema activo
/>
```

**Tipos pré-configurados com defaults temáticos:**

```tsx
<BarChart   data={data} xAxis="month" yAxis="revenue" stacked />
<LineChart  data={data} smooth fill gradient />
<PieChart   data={data} doughnut innerRadius={60} legend="right" />
<AreaChart  data={data} fill stacked />
<ScatterChart data={data} />
<RadarChart data={data} />
```

---

### 14.18 Timeline

**Necessidade:** exibir eventos ordenados no tempo (histórico, auditoria, processo).

```tsx
<Timeline
  items={[
    {
      date: '2024-01-15',
      title: 'Encomenda criada',
      description: 'Encomenda #1234 criada por João.',
      icon: <ShoppingCartIcon />,
      variant: 'info',
    },
    {
      date: '2024-01-16',
      title: 'Pagamento confirmado',
      variant: 'success',
    },
    {
      date: '2024-01-20',
      title: 'Enviado',
      description: 'Tracking: PT123456789',
      variant: 'primary',
      action: { label: 'Rastrear', href: '...' },
    },
  ]}
  orientation="vertical"       // 'vertical' | 'horizontal'
  align="left"                 // 'left' | 'right' | 'alternate'
  connector                    // linha de ligação entre items
  compact={isMobile}
/>
```

---

### 14.19 MeterGroup

**Necessidade:** múltiplas barras de progresso agrupadas (ex: uso de disco por categoria).

```tsx
<MeterGroup
  values={[
    { label: 'Documentos', value: 45, color: '--color-primary' },
    { label: 'Imagens',    value: 30, color: '--color-secondary' },
    { label: 'Vídeos',     value: 20, color: '--color-warning' },
    { label: 'Outros',     value: 5,  color: '--color-text-muted' },
  ]}
  max={100}
  orientation="horizontal"
  showLegend
  showValues
  size="md"
/>
```

---

### 14.20 Splitter / Resizable Panels

**Necessidade:** dois painéis redimensionáveis lado a lado (ex: editor + preview).

```tsx
<Splitter
  layout="horizontal"          // 'horizontal' | 'vertical'
  gutterSize={4}               // largura do separador em px
  stateKey="editor-splitter"   // persistência em localStorage
  stateStorage="localStorage"
>
  <SplitterPanel size={50} minSize={20}>
    <CodeEditor />
  </SplitterPanel>
  <SplitterPanel size={50} minSize={20}>
    <Preview />
  </SplitterPanel>
</Splitter>
```

---

### 14.21 ScrollArea / ScrollPanel

**Necessidade:** área scrollável com scrollbar customizada e consistente entre browsers.

```tsx
<ScrollArea
  height="400px"
  width="100%"
  scrollbarWidth="thin"        // 'thin' | 'normal' | 'hidden'
  scrollbarColor="var(--color-border)"
  scrollIndicators             // fade top/bottom quando há conteúdo
>
  {longContent}
</ScrollArea>
```

---

### 14.22 BlockUI

**Necessidade:** bloquear interacção com uma secção enquanto uma operação está em curso.

```tsx
<BlockUI blocked={isSaving} template={<ProgressSpinner />}>
  <FormSection />
</BlockUI>
```

Diferente do loading state do componente individual — bloqueia uma área arbitrária do DOM com overlay.

---

### 14.23 Divider

**Necessidade:** separação visual entre secções.

```tsx
<Divider
  orientation="horizontal"     // 'horizontal' | 'vertical'
  variant="solid"              // 'solid' | 'dashed' | 'dotted'
  label="ou"                   // texto centrado na linha
  labelPosition="center"       // 'left' | 'center' | 'right'
  spacing="md"
/>
```

---

### 14.24 Spacer

**Necessidade:** espaço vazio flexível entre elementos.

```tsx
<Stack direction="horizontal">
  <Logo />
  <Spacer />                   // empurra o botão para a direita
  <Button>Login</Button>
</Stack>
```

---

### 14.25 AspectRatio

**Necessidade:** manter proporção de conteúdo media (imagens, vídeo, iframes).

```tsx
<AspectRatio ratio={16 / 9}>
  <iframe src="https://youtube.com/..." />
</AspectRatio>
```

---

### 14.26 Image / MediaDisplay

**Necessidade:** imagem responsiva com lazy loading, fallback e lightbox.

```tsx
<Image
  src="/photo.jpg"
  alt="Foto do produto"
  width={800} height={600}
  lazy                         // loading="lazy"
  fallback="/placeholder.jpg"  // se src falhar
  objectFit="cover"
  borderRadius="md"
  preview                      // abre lightbox ao clicar
  zoomable                     // zoom no lightbox
/>
```

---

### 14.27 Galleria / Lightbox

**Necessidade:** galeria de imagens/media com navegação e lightbox.

```tsx
<Galleria
  items={[
    { src: '/img1.jpg', alt: 'Img 1', thumbnail: '/thumb1.jpg' },
    { src: '/video.mp4', type: 'video', thumbnail: '/vthumb.jpg' },
  ]}
  layout="grid"                // 'grid' | 'carousel' | 'masonry'
  columns={3}
  gap={8}
  lightbox
  autoPlay={false}
  slideInterval={3000}
  showThumbnails
  fullScreen
  loop
/>
```

---

### 14.28 Carousel

**Necessidade:** exibição rotativa de conteúdo.

```tsx
<Carousel
  items={slides}
  renderItem={(item) => <SlideCard item={item} />}
  numVisible={3}               // items visíveis por vez
  numScroll={1}                // items a avançar por clique
  responsive={[
    { breakpoint: '768px', numVisible: 1, numScroll: 1 },
  ]}
  autoPlay
  autoPlayInterval={4000}
  loop
  indicators
  controls
  orientation="horizontal"
/>
```

---

### 14.29 ScrollTop

**Necessidade:** botão para voltar ao topo da página, visível após scroll.

```tsx
<ScrollTop
  threshold={300}              // px de scroll antes de aparecer
  behavior="smooth"
  position="bottom-right"
  icon={<ArrowUpIcon />}
  aria-label="Voltar ao topo"
/>
```

---

### 14.30 Terminal

**Necessidade:** terminal interactivo emulado no browser.

```tsx
<Terminal
  welcomeMessage="Bem-vindo ao MyLib CLI"
  prompt="$ "
  onCommand={async (cmd) => await processCommand(cmd)}
  history={commandHistory}
  readOnly={false}
  height="300px"
  theme="dark"
/>
```

---

### 14.31 Session Timeout Warning

**Necessidade:** avisar o utilizador quando a sessão está prestes a expirar.

```tsx
<SessionTimeout
  timeoutMs={SecurityConfig.forms.idleTimeout}  // 30 min
  warningMs={5 * 60 * 1000}                     // aviso 5 min antes
  onExtend={() => refreshSession()}
  onTimeout={() => logout()}
  warningDialog={{
    title: 'Sessão a expirar',
    description: 'A sua sessão expira em {remaining}. Deseja continuar?',
    extendLabel: 'Continuar sessão',
    logoutLabel: 'Terminar sessão',
  }}
/>
```

---

### 14.32 Announcement Bar / Cookie Banner

```tsx
// Announcement Bar — topo da página, dismissível
<AnnouncementBar
  message="🚀 Nova versão disponível — ver novidades"
  action={{ label: 'Saber mais', href: '/changelog' }}
  dismissible
  variant="info"               // 'info' | 'warning' | 'success' | 'danger'
  position="top"               // 'top' | 'bottom'
  storageKey="announcement-v2" // não mostra de novo após dismiss
/>

// Cookie Banner — GDPR compliant
<CookieBanner
  position="bottom"
  categories={[
    { key: 'necessary', label: 'Necessários', required: true },
    { key: 'analytics', label: 'Analíticos', description: 'Google Analytics, etc.' },
    { key: 'marketing', label: 'Marketing' },
  ]}
  onAcceptAll={() => enableAll()}
  onRejectAll={() => disableOptional()}
  onSave={(preferences) => applyPreferences(preferences)}
  privacyPolicyUrl="/privacy"
  storageKey="cookie-consent"
/>
```

---

### 14.33 Ripple Effect (directiva)

**Necessidade:** efeito de onda ao clicar, aplicável a qualquer elemento.

```tsx
// React — via hook
<div {...useRipple()}>
  Clique aqui
</div>

// Angular — via directiva
<div myRipple>Clique aqui</div>

// Blazor — via atributo
<div @onclick="HandleClick" data-ripple>Clique aqui</div>
```

Configurável: cor, duração, opacidade. Desactivável via `prefers-reduced-motion`.

---

## 15. Sistema de Ícones

### Estratégia

A biblioteca não impõe uma biblioteca de ícones. Em vez disso, define um `IconAdapter` que envolve qualquer fonte de ícones.

```typescript
// icon.config.ts
export const IconConfig = {
  adapter: 'lucide',           // 'lucide' | 'phosphor' | 'heroicons' | 'custom'
  defaultSize: 20,
  defaultStroke: 1.5,
  // Para custom icons:
  resolver: (name: string) => import(`./icons/${name}.svg`),
};
```

**Uso nos componentes:**
```tsx
// Sempre por nome, nunca import directo nos componentes da lib
<Icon name="chevron-down" size={16} />
<Icon name="user" color="var(--color-primary)" />
```

**Adaptadores incluídos:**
- Lucide (padrão — MIT, tree-shakeable)
- Phosphor Icons
- Heroicons
- Custom SVG folder

**Blazor — ícones inline SVG:**
```razor
<MyLibIcon Name="chevron-down" Size="16" Color="var(--color-primary)" />
```

---

## 16. Sistema de Tipografia

### Escala

| Token | Valor | Uso |
|---|---|---|
| `--font-size-xs` | 0.75rem / 12px | Labels, captions, badges |
| `--font-size-sm` | 0.875rem / 14px | Texto de UI, botões, inputs |
| `--font-size-md` | 1rem / 16px | Texto de corpo (base) |
| `--font-size-lg` | 1.125rem / 18px | Subtítulos de card |
| `--font-size-xl` | 1.25rem / 20px | Títulos de secção |
| `--font-size-2xl` | 1.5rem / 24px | Títulos de página |
| `--font-size-3xl` | 1.875rem / 30px | Headings grandes |
| `--font-size-4xl` | 2.25rem / 36px | Hero headings |
| `--font-size-5xl` | 3rem / 48px | Display headings |

### Componente Typography

```tsx
<Text variant="body" size="md" color="muted" truncate={2}>...</Text>
<Heading level={2} size="2xl" weight="semibold">Título</Heading>
<Label required>Campo obrigatório</Label>
<Caption>Texto de nota</Caption>
<Code inline>const x = 1;</Code>
<Code language="typescript" showLineNumbers>{codeBlock}</Code>
<Blockquote cite="Autor">Citação.</Blockquote>
<KbdKey>Ctrl+S</KbdKey>    {/* tecla de atalho */}
```

### Regras

- Nunca definir `font-size` em px hard-coded nos componentes
- Usar `rem` sempre (accessibilidade: respeita o zoom do browser)
- Minimum `--font-size-sm` para texto interactivo (botões, inputs)
- Line-height: 1.5 para corpo, 1.2 para headings
- `font-weight: 400` para corpo, `500` para labels, `600–700` para headings

---

## 17. Internacionalização (i18n) e RTL

### i18n

A biblioteca usa um sistema de strings configurável. Os componentes têm strings default em inglês sobrescrevíveis.

```typescript
// i18n.config.ts
export const I18nConfig = {
  locale: 'pt-PT',
  messages: {
    // Tabela
    'table.empty':          'Sem dados',
    'table.emptyFiltered':  'Sem resultados para os filtros aplicados',
    'table.loadingError':   'Erro ao carregar dados',
    'table.selectedCount':  '{count} seleccionados',
    'table.totalRecords':   '{total} registos',
    // Paginação
    'pagination.prev':      'Anterior',
    'pagination.next':      'Próximo',
    'pagination.page':      'Página',
    'pagination.of':        'de',
    // Formulários
    'form.required':        'Campo obrigatório',
    'form.invalid':         'Valor inválido',
    'form.maxLength':       'Máximo {max} caracteres',
    'form.minLength':       'Mínimo {min} caracteres',
    // FileUpload
    'upload.dragDrop':      'Arraste ficheiros ou clique para seleccionar',
    'upload.maxSize':       'Tamanho máximo: {size}',
    'upload.invalidType':   'Tipo de ficheiro não permitido',
    // DataPicker
    'datepicker.clear':     'Limpar',
    'datepicker.today':     'Hoje',
    // Modal
    'modal.close':          'Fechar',
    'modal.confirmClose':   'Tem alterações não guardadas. Deseja sair?',
    // Toast
    'toast.close':          'Fechar',
    'toast.retry':          'Tentar novamente',
    // Confirmação
    'confirm.defaultTitle': 'Tem a certeza?',
    'confirm.ok':           'Confirmar',
    'confirm.cancel':       'Cancelar',
  }
};
```

**Blazor:**
```csharp
// Resources/MyLib.pt-PT.resx
// Consumido via IStringLocalizer<MyLibResources>
```

### RTL (Right-to-Left)

```css
/* Activar RTL */
[dir="rtl"] {
  /* Componentes usam propriedades lógicas CSS */
  /* margin-inline-start em vez de margin-left */
  /* padding-inline-end em vez de padding-right */
  /* border-inline-start em vez de border-left */
}
```

**Regras de implementação:**
- Usar `margin-inline-start/end` em vez de `margin-left/right`
- Usar `padding-inline-start/end`
- Usar `inset-inline-start/end` para posicionamento absoluto
- Ícones direccionais (setas, chevrons) invertem com `transform: scaleX(-1)` em RTL
- Drawer `side="right"` torna-se `side="left"` em RTL automaticamente
- Testar com árabe (`ar`), hebraico (`he`) e persa (`fa`)

---

## 18. Implementação por Framework — Guias Específicos

### 18.1 React — Guia de Implementação

#### ThemeProvider

```tsx
// App.tsx
import { ThemeProvider } from '@mylib/react';
import { myCustomTheme } from './theme';

function App() {
  return (
    <ThemeProvider theme={myCustomTheme} defaultTheme="light">
      <RouterProvider router={router} />
    </ThemeProvider>
  );
}

// Hook para acesso ao tema
const { theme, setTheme, resolvedTheme } = useTheme();
```

#### DndProvider
```tsx
import { DndProvider } from '@mylib/react';
// Deve envolver qualquer componente que use drag & drop
<DndProvider><App /></DndProvider>
```

#### ToastProvider (singleton imperativo)
```tsx
// _app.tsx — uma vez
<ToastProvider position="top-right" />

// Em qualquer ficheiro
import { toast } from '@mylib/react';
toast.success('Guardado!');
```

#### React Hook Form + Componentes

```tsx
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Input, Select, DatePicker } from '@mylib/react';

const { control, handleSubmit } = useForm({ resolver: zodResolver(schema) });

<Controller
  name="email"
  control={control}
  render={({ field, fieldState }) => (
    <Input
      {...field}
      label="Email"
      error={fieldState.error?.message}
    />
  )}
/>
```

#### Server-Side Rendering (Next.js)

```tsx
// Os componentes são SSR-safe por padrão
// ThemeProvider lê o cookie de tema para evitar flash
// Skeleton screens evitam hydration mismatch

// next.config.ts
// @mylib/react usa apenas CSS vars — sem problemas de hydration
```

---

### 18.2 Angular — Guia de Implementação

#### Configuração do módulo / standalone

```typescript
// app.config.ts (standalone, Angular 17+)
import { provideMyLib } from '@mylib/angular';

export const appConfig: ApplicationConfig = {
  providers: [
    provideMyLib({
      theme: 'default',
      locale: 'pt-PT',
      security: SecurityConfig,
      shortcuts: ShortcutsConfig,
    }),
  ],
};
```

#### ThemeService

```typescript
// Injectado em qualquer componente ou service
constructor(private theme: ThemeService) {}

this.theme.setTheme('glass');
this.theme.getTheme();         // Observable<ThemeName>
this.theme.tokens;             // acesso aos tokens como objecto TS
```

#### Formulários Reactivos

```typescript
// ControlValueAccessor implementado em todos os inputs
// Funciona com FormControl, FormGroup, FormBuilder

this.form = this.fb.group({
  email:    ['', [Validators.required, Validators.email]],
  password: ['', [Validators.required, Validators.minLength(8)]],
});
```

```html
<!-- Template -->
<ml-input
  label="Email"
  formControlName="email"
  [error]="form.get('email')?.errors | formError">
</ml-input>
```

#### Signals (Angular 17+)

```typescript
// Componentes expõem signal-based API
readonly value = input.required<string>();
readonly onChange = output<string>();

// Estado interno com signals
private _loading = signal(false);
readonly loading = this._loading.asReadonly();
```

---

### 18.3 Blazor — Guia de Implementação

#### Configuração da RCL

```csharp
// Program.cs
builder.Services.AddMyLib(options => {
    options.Theme = "default";
    options.Locale = "pt-PT";
    options.Security = SecurityConfig;
});
```

#### Importar na aplicação

```razor
<!-- _Imports.razor -->
@using MyLib.Blazor.Components
@using MyLib.Blazor.Services
```

```html
<!-- wwwroot/index.html (WASM) ou _Host.cshtml (Server) -->
<link rel="stylesheet" href="_content/MyLib.Blazor/theme.css" />
<script src="_content/MyLib.Blazor/mylib.js"></script>
```

#### Anatomia de um componente Razor

```
Components/
  Button/
    Button.razor          → template + parâmetros
    Button.razor.css      → estilos com CSS isolation
    Button.razor.cs       → code-behind C# (lógica, eventos)
```

```razor
@* Button.razor *@
@inherits ButtonBase

<button
    class="@CssClass"
    type="@Type"
    disabled="@(Disabled || Loading)"
    @onclick="HandleClick"
    @attributes="AdditionalAttributes">

    @if (Loading) {
        <Spinner Size="SpinnerSize.Sm" />
    }
    @if (Icon is not null) {
        @Icon
    }
    @ChildContent
</button>
```

```csharp
// ButtonBase.cs
public abstract class ButtonBase : ComponentBase
{
    [Parameter] public ButtonVariant Variant { get; set; } = ButtonVariant.Primary;
    [Parameter] public ButtonSize Size { get; set; } = ButtonSize.Md;
    [Parameter] public bool Loading { get; set; }
    [Parameter] public bool Disabled { get; set; }
    [Parameter] public EventCallback OnClick { get; set; }
    [Parameter] public RenderFragment? ChildContent { get; set; }
    [Parameter] public RenderFragment? Icon { get; set; }
    [Parameter(CaptureUnmatchedValues = true)]
    public Dictionary<string, object>? AdditionalAttributes { get; set; }

    protected string CssClass => BuildCssClass();
    private string BuildCssClass() =>
        CssBuilder.Default("ml-btn")
            .AddClass($"ml-btn--{Variant.ToString().ToLower()}")
            .AddClass($"ml-btn--{Size.ToString().ToLower()}")
            .AddClass("ml-btn--loading", Loading)
            .Build();

    protected async Task HandleClick() {
        if (!Disabled && !Loading)
            await OnClick.InvokeAsync();
    }
}
```

#### Troca de tema em runtime

```csharp
// ThemeService.cs
public class ThemeService
{
    private readonly IJSRuntime _js;
    public ThemeService(IJSRuntime js) => _js = js;

    public async Task SetThemeAsync(string theme) =>
        await _js.InvokeVoidAsync("mylib.setTheme", theme);
        // JS: document.documentElement.setAttribute('data-theme', theme)
}
```

#### CascadingParameter para tema

```razor
@* ThemeContext.razor — envolve toda a app *@
<CascadingValue Value="this">
    @ChildContent
</CascadingValue>

@* Em qualquer componente filho: *@
[CascadingParameter] public ThemeContext? Theme { get; set; }
```

#### bUnit — Testes de componentes

```csharp
// ButtonTests.cs
public class ButtonTests : TestContext
{
    [Fact]
    public void Button_Renders_With_Primary_Variant()
    {
        var cut = RenderComponent<Button>(p => p
            .Add(b => b.Variant, ButtonVariant.Primary)
            .AddChildContent("Clique aqui"));

        cut.Find("button").ClassList.Should().Contain("ml-btn--primary");
    }

    [Fact]
    public void Button_Loading_Disables_Click()
    {
        var clicked = false;
        var cut = RenderComponent<Button>(p => p
            .Add(b => b.Loading, true)
            .Add(b => b.OnClick, EventCallback.Factory.Create(this, () => clicked = true)));

        cut.Find("button").Click();
        clicked.Should().BeFalse();
    }

    [Fact]
    public void Button_Has_Correct_Aria_Attributes_When_Loading()
    {
        var cut = RenderComponent<Button>(p => p.Add(b => b.Loading, true));
        cut.Find("button").GetAttribute("aria-busy").Should().Be("true");
    }
}
```

---

## 19. Composição de Componentes — Padrões

### 19.1 Compound Components (React)

Padrão para componentes complexos com sub-componentes relacionados:

```tsx
// API de composição
<DataTable>
  <DataTable.Toolbar>
    <DataTable.Title>Utilizadores</DataTable.Title>
    <DataTable.TotalBadge />
    <DataTable.Spacer />
    <DataTable.Actions>
      <Button onClick={openCreate}>Criar</Button>
    </DataTable.Actions>
  </DataTable.Toolbar>

  <DataTable.Filters>
    <DataTable.SearchFilter placeholder="Pesquisar..." />
    <DataTable.ColumnFilter column="status" />
  </DataTable.Filters>

  <DataTable.Body columns={columns} data={data} />

  <DataTable.Footer>
    <DataTable.Pagination />
    <DataTable.PageSize />
  </DataTable.Footer>
</DataTable>
```

### 19.2 Render Props e Slots (Angular)

```html
<!-- Angular: ng-content com selector -->
<ml-data-table [data]="data" [columns]="columns">
  <ng-container mlTableToolbar>
    <ml-button (click)="openCreate()">Criar</ml-button>
  </ng-container>

  <ng-container mlTableEmpty>
    <ml-empty-state title="Sem dados" />
  </ng-container>

  <ng-container mlTableFooter>
    <ml-pagination />
  </ng-container>
</ml-data-table>
```

### 19.3 RenderFragment Slots (Blazor)

```razor
<MlDataTable TItem="User" Data="@users" Columns="@columns">
    <ToolbarTemplate>
        <MlButton OnClick="OpenCreate">Criar</MlButton>
    </ToolbarTemplate>
    <EmptyTemplate>
        <MlEmptyState Title="Sem utilizadores" />
    </EmptyTemplate>
    <RowDetailTemplate Context="user">
        <UserDetail User="@user" />
    </RowDetailTemplate>
</MlDataTable>
```

---

## 20. Versionamento & Changelog

### Estratégia semântica

```
MAJOR (1.0.0 → 2.0.0)  → breaking changes em API de componentes
MINOR (1.0.0 → 1.1.0)  → novos componentes ou props, retrocompatível
PATCH (1.0.0 → 1.0.1)  → bugfixes, ajustes visuais, sem quebrar API
```

### Sincronização entre packages

| Package npm | Package NuGet | Versão |
|---|---|---|
| `@mylib/tokens@1.2.0` | `MyLib.Tokens 1.2.0` | Em sync |
| `@mylib/react@1.2.0` | — | Peer dep: `@mylib/tokens@^1.2.0` |
| `@mylib/angular@1.2.0` | — | Peer dep: `@mylib/tokens@^1.2.0` |
| — | `MyLib.Blazor 1.2.0` | Inclui tokens como embedded resource |

### Changesets (gestão de changelog)

```bash
# Criar uma change entry
pnpm changeset

# Versionar e gerar CHANGELOG.md
pnpm changeset version

# Publicar (CI/CD faz isto automaticamente no merge para main)
pnpm changeset publish
```

---

## 21. CLI de Scaffold

```bash
# Instalar
npm install -g @mylib/cli

# Criar um novo projecto com a biblioteca configurada
mylib init my-project --framework react --theme default

# Adicionar um componente personalizado à biblioteca
mylib add component --name CustomCard --framework react

# Gerar um preset de tema
mylib theme create --name corporate --base default

# Validar a configuração de segurança
mylib security audit

# Ver atalhos configurados
mylib shortcuts list

# Actualizar tokens de um ficheiro Figma
mylib tokens sync --figma-token <token> --file-key <key>
```

---

## 22. Integração com Ferramentas de Design

### Figma

- Plugin **Figma Tokens** (ou **Token Studio**) sincroniza os `tokens.json` com variáveis Figma
- Fluxo: Figma → JSON → Style Dictionary → CSS vars / SCSS / TS / C#
- Cada release de tokens regenera os outputs automaticamente via CI

### Storybook

- Todos os componentes têm stories para cada variante e estado
- **Storybook Controls** permitem explorar props interactivamente
- **Chromatic** faz visual regression em cada PR (compara screenshots)
- **Storybook a11y addon** verifica ARIA e contraste em cada story
- Storybook publicado como site estático em cada release

### Figma → Code (referência)

```
Token  : color.primary     → --color-primary → $color-primary → Color.Primary (C#)
Spacing: space.4           → --spacing-4     → $spacing-4     → Spacing.S4
```

---

---

## 23. Componentes Bootstrap Remanescentes

### 23.1 Scrollspy

**Necessidade:** destacar automaticamente o link de navegação correspondente à secção visível no viewport.

```tsx
<Scrollspy
  targets={['#intro', '#features', '#pricing', '#contact']}
  offset={80}                   // compensar navbar sticky
  activeClass="is-active"
>
  <nav>
    <a href="#intro">Introdução</a>
    <a href="#features">Funcionalidades</a>
    <a href="#pricing">Preços</a>
    <a href="#contact">Contacto</a>
  </nav>
</Scrollspy>

// Ou via hook
const { activeId } = useScrollspy({
  targets: ['#intro', '#features', '#pricing'],
  offset: 80,
});
```

**Comportamento:** usa `IntersectionObserver`. Actualiza o estado activo conforme as secções entram e saem do viewport. Sem `scroll` listeners directos (melhor performance).

---

### 23.2 Figure / Caption

**Necessidade:** imagem semântica com legenda associada.

```tsx
<Figure
  src="/chart.png"
  alt="Gráfico de vendas Q4"
  caption="Figura 1 — Vendas do 4.º trimestre de 2024"
  captionAlign="center"       // 'left' | 'center' | 'right'
  borderRadius="md"
  maxWidth={600}
/>
```

Renderiza `<figure>` + `<figcaption>` semânticos.

---

### 23.3 Close Button

**Necessidade:** botão de fechar reutilizável e acessível, independente do contentor.

```tsx
<CloseButton
  onClick={handleClose}
  size="md"                   // 'sm' | 'md' | 'lg'
  variant="default"           // 'default' | 'white' (para fundos escuros)
  aria-label="Fechar"
  disabled={false}
/>
```

Usado internamente em Modal, Alert, Toast, Drawer. Pode ser usado standalone.

---

### 23.4 Placeholder (Loading Skeleton — variante Bootstrap)

Já coberto em **§10.35 Skeleton**. Esta variante segue o padrão Bootstrap com `animation="wave"` ou `animation="glow"`.

```tsx
<Placeholder width="75%" animation="wave" />
<Placeholder width="100%" animation="glow" height={20} borderRadius="sm" />

// Bloco de texto simulado
<PlaceholderParagraph lines={3} lastLineWidth="60%" />

// Botão desactivado simulado
<Placeholder as="button" width={100} />
```

---

## 24. Componentes PrimeNG Remanescentes

### 24.1 DynamicDialog

**Necessidade:** abrir modais dinamicamente sem declarar o componente no template.

```tsx
// React — via hook imperativo
const { open, close } = useDynamicDialog();

open(UserDetailModal, {
  props: { userId: '123' },
  dialogProps: { title: 'Detalhe do utilizador', size: 'lg' },
  onClose: (result) => handleResult(result),
});

// Angular — via service
constructor(private dialog: DynamicDialogService) {}

const ref = this.dialog.open(UserDetailComponent, {
  header: 'Detalhe',
  width: '50vw',
  data: { userId: '123' },
});
ref.onClose.subscribe((result) => this.handleResult(result));
```

**Diferença do Modal declarativo:** não exige que o componente de destino esteja no template pai. Útil para modais abertos por acções em tabelas, context menus, etc.

---

### 24.2 ConfirmDialog / ConfirmPopup

```tsx
// ConfirmDialog — dialog central
const confirmed = await confirm({
  title:        'Apagar registo?',
  message:      'Esta acção não pode ser desfeita.',
  acceptLabel:  'Apagar',
  rejectLabel:  'Cancelar',
  acceptVariant:'danger',
  icon:         <WarningIcon />,
});

// ConfirmPopup — popover junto ao trigger (menos intrusivo)
<ConfirmPopup
  trigger={<Button variant="danger">Apagar</Button>}
  message="Tem a certeza?"
  onAccept={handleDelete}
  acceptLabel="Sim, apagar"
  rejectLabel="Não"
  placement="top"
/>
```

---

### 24.3 Fieldset

**Necessidade:** agrupar campos de formulário com legenda e colapso opcional.

```tsx
<Fieldset
  legend="Informações de faturação"
  collapsible
  collapsed={false}
  onToggle={setCollapsed}
  toggleable
>
  <Input label="Nome na fatura" />
  <Input label="NIF" />
  <AddressFields />
</Fieldset>
```

Renderiza `<fieldset>` + `<legend>` semânticos. Melhora a acessibilidade de formulários longos.

---

### 24.4 ImageCompare

**Necessidade:** comparação lado a lado de duas imagens com slider divisor.

```tsx
<ImageCompare
  before={{ src: '/before.jpg', alt: 'Antes' }}
  after={{ src: '/after.jpg',  alt: 'Depois' }}
  defaultPosition={50}         // posição inicial do slider (%)
  orientation="horizontal"     // 'horizontal' | 'vertical'
  handleSize={40}
  keyboard                     // ← → movem o handle
/>
```

---

## 25. Performance — Guia Detalhado

### 25.1 Virtual Scroll

Activar sempre que uma lista ou tabela pode ter > 100 itens:

```tsx
// Tabela
<DataTable virtual rowHeight={52} data={largeDataset} />

// Lista
<VirtualScroller items={allItems} itemSize={72} height="600px" />

// Select / MultiSelect com muitas opções
<Select options={countries} virtualScroll itemSize={36} />
```

**Requisito:** `itemSize` fixo é mais performante que dinâmico. Usar `rowHeight` estimado para conteúdo dinâmico.

### 25.2 Memoização em tabelas

```tsx
// Células de tabela não devem re-renderizar se o valor não mudou
const columns = useMemo(() => [
  { key: 'name', render: memo(NameCell) },
  { key: 'status', render: memo(StatusBadge) },
], []);

// Dados estabilizados com referência
const stableData = useStableData(apiData);
```

**Angular:** `OnPush` change detection em todos os componentes da lib. Componentes de tabela detectam mudanças apenas por referência.

**Blazor:** `ShouldRender()` override em componentes de célula para evitar re-renders desnecessários.

### 25.3 Lazy Loading de componentes pesados

```tsx
// React — lazy import
const GanttChart   = lazy(() => import('@mylib/react/gantt'));
const RichTextEditor = lazy(() => import('@mylib/react/editor'));
const Calendar     = lazy(() => import('@mylib/react/calendar'));

// Com Suspense + Skeleton
<Suspense fallback={<SkeletonRect height={400} />}>
  <GanttChart tasks={tasks} />
</Suspense>
```

```typescript
// Angular — lazy loaded routes / deferred views
// @defer (on viewport) — Angular 17+
@defer (on viewport) {
  <ml-gantt-chart [tasks]="tasks" />
} @placeholder {
  <ml-skeleton-rect height="400px" />
}
```

### 25.4 Debounce / Throttle

| Situação | Estratégia | Valor padrão |
|---|---|---|
| Search input | debounce | 300ms |
| Async validation | debounce | 500ms |
| Resize handler | debounce | 150ms |
| Scroll handler | throttle | 16ms (1 frame) |
| Drag move | throttle | 16ms |
| Window resize | debounce | 200ms |

### 25.5 Bundle splitting

```
@mylib/react
  ├── core (Button, Input, Badge, Avatar, Tooltip, Spinner)   ~15 KB gz
  ├── forms (Select, DatePicker, FileUpload, RichText)        ~40 KB gz
  ├── data  (DataTable, Tree, VirtualScroller)                ~35 KB gz
  ├── overlay (Modal, Drawer, Toast, Popover)                 ~12 KB gz
  ├── advanced (Kanban, Calendar, Gantt, FileExplorer)        ~60 KB gz
  └── sections (Hero, Pricing, Features, Footer…)             ~20 KB gz
```

Cada sub-path é tree-shakeable. Import apenas o que se usa:

```typescript
import { Button } from '@mylib/react';          // só Button
import { DataTable } from '@mylib/react/data';  // só Data bundle
```

---

## 26. Suporte de Browsers & Ambientes

| Browser | Versão mínima | Notas |
|---|---|---|
| Chrome / Edge | 109+ | Suporte completo |
| Firefox | 115+ | Suporte completo |
| Safari | 16.4+ | CSS `@container` queries; testar RTL |
| iOS Safari | 16.4+ | Touch events, viewport units |
| Android Chrome | 109+ | Touch, haptic feedback |
| Samsung Internet | 20+ | |
| Opera | 95+ | |

| Ambiente | Suporte | Notas |
|---|---|---|
| Next.js 14+ | ✓ | SSR + RSC compatível |
| Remix | ✓ | SSR compatível |
| Vite | ✓ | Dev + build |
| Angular CLI 17+ | ✓ | Standalone + SSR (Angular Universal) |
| Blazor WASM | ✓ | .NET 8+ |
| Blazor Server | ✓ | .NET 8+ |
| Blazor Hybrid (MAUI) | ✓ | WebView; CSS isolation preservada |
| Electron | ✓ | WebView; shortcuts configurados |
| PWA | ✓ | offline states via `navigator.onLine` |

**CSS Features usadas:**
- CSS Custom Properties (variáveis) — universalmente suportado
- CSS Grid + Flexbox — universalmente suportado
- CSS `@container` queries — Chrome 105+, Safari 16, Firefox 110+
- CSS Logical Properties — Chrome 89+, Safari 15+, Firefox 87+
- `dvh` / `svh` viewport units — Chrome 108+, Safari 15.4+

---

## 27. Guia de Migração

### 27.1 Migrar de Bootstrap 5

**Estratégia:** substituição gradual. Bootstrap e MyLib coexistem durante a migração.

```bash
# 1. Instalar MyLib sem remover Bootstrap
npm install @mylib/react @mylib/tokens

# 2. Adicionar theme.css antes do Bootstrap
# index.html
<link rel="stylesheet" href="@mylib/tokens/theme.css" />
<link rel="stylesheet" href="bootstrap/dist/css/bootstrap.min.css" />

# 3. Substituir componente a componente, começando pelos atoms
# 4. Remover Bootstrap quando todos os componentes estiverem migrados
```

**Mapeamento de componentes:**

| Bootstrap | MyLib | Notas |
|---|---|---|
| `.btn .btn-primary` | `<Button variant="primary">` | |
| `.form-control` | `<Input>` | Mais funcionalidades |
| `.modal` | `<Modal>` | Portal-based |
| `.dropdown` | `<DropdownMenu>` | |
| `.navbar` | `<Navbar>` | |
| `.card` | `<Card>` | |
| `.alert` | `<Alert>` | |
| `.badge` | `<Badge>` | |
| `.spinner-border` | `<Spinner>` | |
| `.table` | `<DataTable>` | Muito mais funcionalidades |
| `.pagination` | `<Pagination>` | |
| `.accordion` | `<Accordion>` | |
| `.tooltip` | `<Tooltip>` | |
| `.popover` | `<Popover>` | |
| `.carousel` | `<Carousel>` | |
| `.offcanvas` | `<Drawer side="right">` | |
| `.toast` | `<Toast>` via `toast.info()` | API imperativa |
| `.progress` | `<ProgressBar>` | |
| `.placeholder` | `<Skeleton>` | |
| `col-md-6` | `<GridItem spanMd={6}>` | |
| `.d-flex .gap-2` | `<Stack gap={2}>` | |
| `.container-xl` | `<Container size="xl">` | |

### 27.2 Migrar de PrimeNG (Angular)

```bash
npm install @mylib/angular
# Importar MyLibModule / standalone components
# Substituir p-* por ml-* gradualmente
```

| PrimeNG | MyLib Angular | Notas |
|---|---|---|
| `p-button` | `ml-button` | |
| `p-inputtext` | `ml-input` | |
| `p-table` | `ml-data-table` | |
| `p-dialog` | `ml-modal` | |
| `p-toast` | Serviço `ToastService` | |
| `p-calendar` | `ml-date-picker` | |
| `p-dropdown` | `ml-select` | |
| `p-multiSelect` | `ml-multi-select` | |
| `p-autocomplete` | `ml-autocomplete` | |
| `p-fileUpload` | `ml-file-upload` | |
| `p-chart` | `ml-chart` | |
| `p-tree` | `ml-tree` | |
| `p-treeTable` | `ml-tree-table` | |
| `p-ganttChart` | `ml-gantt` | |
| `p-kanban` | `ml-kanban` | |
| `p-timeline` | `ml-timeline` | |
| `p-skeleton` | `ml-skeleton` | |
| `p-progressBar` | `ml-progress-bar` | |
| `p-splitter` | `ml-splitter` | |
| `p-scrollTop` | `ml-scroll-top` | |

---

## 28. Checklist de Acessibilidade por Componente

Cada componente deve passar neste checklist antes de ser marcado como estável:

### Checklist Base (todos os componentes)
- [ ] Elemento HTML semântico correcto (não usar `div` para botões ou inputs)
- [ ] Focus ring visível (`outline` ou `box-shadow` customizado)
- [ ] Contraste de cor ≥ 4.5:1 (texto normal) ou ≥ 3:1 (texto grande / ícones)
- [ ] Acessível por teclado (`Tab`, `Shift+Tab`, activação por `Enter`/`Space`)
- [ ] `aria-label` ou `aria-labelledby` em todos os elementos sem texto visível
- [ ] Testado com NVDA + Chrome e VoiceOver + Safari

### Inputs
- [ ] `<label>` sempre associado via `for`/`htmlFor` ou wrapping
- [ ] `aria-required` quando obrigatório
- [ ] `aria-invalid="true"` + `aria-errormessage` quando em estado de erro
- [ ] `aria-describedby` para hints
- [ ] Nunca `autocomplete="off"` em campos normais (prejudica utilizadores com dificuldades motoras)

### Modal / Dialog
- [ ] `role="dialog"` + `aria-modal="true"`
- [ ] `aria-labelledby` apontando para o título
- [ ] Focus trap activo (Tab não sai do modal)
- [ ] Foco vai para o primeiro elemento interactivo ao abrir
- [ ] Foco volta ao trigger ao fechar
- [ ] Fecha com `Escape`

### Tabela
- [ ] `<table>` semântica com `<thead>`, `<tbody>`, `<th scope="col">`
- [ ] Cabeçalhos de coluna com `aria-sort` quando ordenável
- [ ] Linhas seleccionáveis com `aria-selected`
- [ ] `aria-live="polite"` em zona de paginação e filtros
- [ ] `caption` ou `aria-label` na tabela

### DataGrid em modo CardList (mobile)
- [ ] Cada card tem `role="row"` ou é landmark semântico
- [ ] Acções de swipe têm alternativa por teclado
- [ ] Acções de swipe têm `aria-label` descritivo

### Toast / Notificação
- [ ] `role="status"` para mensagens informativas
- [ ] `role="alert"` para erros e avisos
- [ ] `aria-live="polite"` para success, `aria-live="assertive"` para erros
- [ ] Botão de fechar com `aria-label="Fechar notificação"`

### Dropdown / Select
- [ ] `role="listbox"` + `role="option"` ou `role="combobox"`
- [ ] `aria-expanded` no trigger
- [ ] `aria-activedescendant` aponta para a opção em foco
- [ ] Keyboard: `↓↑` navegar, `Enter` seleccionar, `Escape` fechar

### Tabs
- [ ] `role="tablist"` + `role="tab"` + `role="tabpanel"`
- [ ] `aria-selected` na tab activa
- [ ] `aria-controls` liga tab ao painel
- [ ] `←→` navega entre tabs (não `Tab`)
- [ ] `Tab` vai para o conteúdo do painel activo

### Tooltip
- [ ] `role="tooltip"` no conteúdo
- [ ] `aria-describedby` no trigger apontando para o tooltip
- [ ] Visível ao focus do teclado (não só ao hover)
- [ ] Nunca contém informação crítica (não acessível por touch)

### Kanban
- [ ] Cards têm `role="article"` ou `role="listitem"` dentro de `role="list"`
- [ ] Colunas têm `aria-label` com nome e contagem
- [ ] Drag & drop tem alternativa por teclado (Ctrl+Arrow para mover card)
- [ ] Anúncio via `aria-live` ao mover card ("Card X movido para coluna Y")

### File Explorer
- [ ] `role="tree"` + `role="treeitem"`
- [ ] `aria-expanded` em pastas
- [ ] `aria-selected` em items seleccionados
- [ ] `aria-level` indica profundidade na hierarquia
- [ ] F2 para renomear anunciado pelo screen reader

---

## 29. Referência Rápida — Quick Reference

### Tokens mais usados

```css
/* Cores */
var(--color-primary)        var(--color-secondary)
var(--color-success)        var(--color-danger)
var(--color-warning)        var(--color-info)
var(--color-surface)        var(--color-surface-raised)
var(--color-text)           var(--color-text-muted)
var(--color-border)

/* Espaçamento */
var(--spacing-1)   /* 4px */    var(--spacing-2)   /* 8px */
var(--spacing-3)   /* 12px */   var(--spacing-4)   /* 16px */
var(--spacing-6)   /* 24px */   var(--spacing-8)   /* 32px */
var(--spacing-12)  /* 48px */   var(--spacing-16)  /* 64px */

/* Radius */
var(--radius-sm)   /* 4px */    var(--radius-md)   /* 8px */
var(--radius-lg)   /* 12px */   var(--radius-full) /* 9999px */

/* Sombras */
var(--shadow-sm)   var(--shadow-md)   var(--shadow-lg)   var(--shadow-xl)

/* Animação */
var(--duration-fast)   /* 150ms */   var(--duration-normal)  /* 300ms */
var(--easing-default)              var(--easing-bounce)

/* Z-index */
var(--z-dropdown)  /* 1000 */   var(--z-modal)   /* 1300 */
var(--z-toast)     /* 1400 */   var(--z-tooltip) /* 1500 */
```

### Atalhos mais usados

| Atalho | Acção |
|---|---|
| `/` ou `Ctrl+K` | Busca global |
| `?` | Painel de atalhos |
| `Escape` | Fechar modal / overlay activo |
| `Ctrl+B` | Toggle sidebar |
| `F5` / `Ctrl+R` | Refresh da tabela |
| `F2` | Editar célula / renomear ficheiro |
| `Ctrl+A` | Seleccionar tudo (tabela / file explorer) |
| `Delete` | Apagar item(s) seleccionado(s) |
| `↓↑` | Navegar linhas na tabela / items na lista |
| `←→` | Navegar colunas / tabs / meses no calendário |
| `Ctrl+Enter` | Submeter formulário |
| `Ctrl+Z` | Desfazer (editor) |
| `Shift+F10` | Context menu do item em foco |

### Instalar e começar (React)

```bash
npm install @mylib/react @mylib/tokens

# App.tsx
import { ThemeProvider } from '@mylib/react';
import '@mylib/tokens/theme.css';

export default function App() {
  return (
    <ThemeProvider defaultTheme="default">
      <YourApp />
    </ThemeProvider>
  );
}
```

### Instalar e começar (Angular)

```bash
npm install @mylib/angular @mylib/tokens

# angular.json — styles
"styles": ["node_modules/@mylib/tokens/theme.css", "src/styles.css"]

# app.config.ts
import { provideMyLib } from '@mylib/angular';
export const appConfig = {
  providers: [provideMyLib({ theme: 'default', locale: 'pt-PT' })]
};
```

### Instalar e começar (Blazor)

```bash
dotnet add package MyLib.Blazor

# wwwroot/index.html
<link rel="stylesheet" href="_content/MyLib.Blazor/theme.css" />
<script src="_content/MyLib.Blazor/mylib.js"></script>

# Program.cs
builder.Services.AddMyLib();

# _Imports.razor
@using MyLib.Blazor.Components
```

### Mudar tema

```tsx
// React
const { setTheme } = useTheme();
setTheme('glass');             // 'default' | 'dark' | 'glass' | 'neu' | 'high-contrast'

// Angular
this.themeService.setTheme('dark');

// Blazor
await ThemeService.SetThemeAsync("dark");

// CSS directo (qualquer framework)
document.documentElement.setAttribute('data-theme', 'glass');
```

### Publicar (CI/CD)

```bash
# Criar changeset
pnpm changeset

# Aplicar versões
pnpm changeset version

# Publicar (automatizado no GitHub Actions ao merge em main)
pnpm changeset publish          # → npm
dotnet nuget push MyLib.Blazor  # → NuGet
```

---

## 30. Princípio "Fill Available Space"

### 30.1 Filosofia

Componentes não definem o seu próprio tamanho — adaptam-se ao espaço que o contentor lhes dá. O layout decide os tamanhos; os componentes preenchem.

> **Regra:** nenhum componente da biblioteca define `width` ou `height` fixos por padrão. Apenas define limites mínimos (`min-width`, `min-height`) para garantir usabilidade.

Isto significa que uma `<DataTable>` dentro de um painel de 400px ocupa 400px. A mesma tabela num painel de 1200px ocupa 1200px. Sem configuração extra.

### 30.2 Tokens de tamanho mínimo

Cada componente tem tokens de dimensão mínima. Abaixo desses valores o componente colapsa ou adapta o layout:

```css
/* Tabela */
--table-min-width:        400px;   /* abaixo → CardList automático */
--table-min-height:       200px;

/* Sidebar de navegação */
--sidebar-min-width:      48px;    /* colapsada (só ícones) */
--sidebar-max-width:      320px;

/* Panel de detalhe */
--detail-panel-min-width: 280px;
--detail-panel-max-width: 60vw;

/* Modal */
--modal-min-width:        320px;
--modal-max-width-sm:     448px;
--modal-max-width-md:     640px;
--modal-max-width-lg:     896px;
--modal-max-width-xl:     1152px;

/* Inputs */
--input-min-width:        120px;   /* abaixo disto o label trunca */

/* Kanban coluna */
--kanban-col-min-width:   240px;
--kanban-col-max-width:   400px;

/* Gantt row */
--gantt-row-height:       40px;
--gantt-table-min-width:  200px;
```

### 30.3 Prop `fill`

Qualquer componente aceita a prop `fill` para forçar `width: 100%` + `height: 100%` dentro do seu contentor imediato:

```tsx
// Sem fill → ocupa o espaço natural do conteúdo
<DataTable data={data} />

// Com fill → expande para preencher o contentor pai completamente
<DataTable data={data} fill />
<Calendar fill />
<RichTextEditor fill />
<GanttChart fill />
```

Internamente implementado como:

```css
.ml-component[data-fill="true"] {
  width:  100%;
  height: 100%;
  min-height: 0;   /* essencial em flex containers */
  flex:   1 1 0;
}
```

### 30.4 Regras CSS de contentor

Qualquer area de layout que receba componentes deve seguir:

```css
.layout-area {
  display:        flex;
  flex-direction: column;
  min-height:     0;        /* ← crítico: sem isto componentes não crescem */
  overflow:       hidden;
  flex:           1 1 0;
}
```

A regra `min-height: 0` é a mais esquecida e a que causa mais problemas de overflow em layouts flex aninhados. A biblioteca força-a em todos os contentores de layout.

---

## 31. WorkspaceLayout — Layout de Painéis Redimensionáveis

Inspirado no VS Code, IntelliJ, Figma e ferramentas similares. Permite construir qualquer layout de aplicação com painéis arrastáveis, colapsáveis e persistentes.

### 31.1 Conceito

```
┌─────────────────────────────────────────────────────────────┐
│  WorkspaceLayout                                            │
│  ┌──────────┬──────────────────────────────┬─────────────┐  │
│  │          │                              │             │  │
│  │  Panel   │        Panel (main)          │   Panel     │  │
│  │  (left)  │                              │   (right)   │  │
│  │          ├──────────────────────────────┤  opcional   │  │
│  │          │                              │             │  │
│  │          │   Panel (bottom)             │             │  │
│  └──────────┴──────────────────────────────┴─────────────┘  │
└─────────────────────────────────────────────────────────────┘
      ↑ handle          ↑ handle                  ↑ handle
      arrastar          arrastar                  arrastar
      redimensiona      redimensiona              redimensiona
```

Cada linha `↑ handle` é um `<PanelResizeHandle>` — a separação arrastável entre painéis.

### 31.2 API

```tsx
import {
  WorkspaceLayout,
  PanelGroup,
  Panel,
  PanelResizeHandle,
} from '@mylib/react/layout';

<WorkspaceLayout
  stateKey="main-workspace"       // persistência de tamanhos em localStorage
  onLayoutChange={(sizes) => {}}  // callback com tamanhos actuais (%)
>
  {/* Grupo horizontal: sidebar | conteúdo */}
  <PanelGroup direction="horizontal">

    {/* Painel esquerdo — sidebar */}
    <Panel
      id="sidebar"
      defaultSize={20}            // % do espaço disponível
      minSize={5}                 // % mínima (≈ 48px em full HD)
      maxSize={35}
      collapsible
      collapsedSize={3}           // % quando colapsado (só ícones)
      onCollapse={() => setCollapsed(true)}
      onExpand={() => setCollapsed(false)}
    >
      <Sidebar collapsed={isCollapsed} />
    </Panel>

    <PanelResizeHandle />

    {/* Grupo vertical: editor | terminal */}
    <PanelGroup direction="vertical">

      {/* Painel principal */}
      <Panel id="main" defaultSize={70} minSize={30}>
        <MainContent />
      </Panel>

      <PanelResizeHandle />

      {/* Painel inferior — terminal / logs */}
      <Panel
        id="bottom"
        defaultSize={30}
        minSize={10}
        maxSize={60}
        collapsible
        collapsedSize={0}
      >
        <BottomPanel />
      </Panel>

    </PanelGroup>

    <PanelResizeHandle />

    {/* Painel direito — detalhe / propriedades */}
    <Panel
      id="right"
      defaultSize={25}
      minSize={15}
      maxSize={45}
      collapsible
      collapsedSize={0}
      hidden={!showRightPanel}
    >
      <DetailPanel />
    </Panel>

  </PanelGroup>
</WorkspaceLayout>
```

### 31.3 PanelResizeHandle — Handle de redimensionamento

```tsx
<PanelResizeHandle
  direction="horizontal"         // automático a partir do PanelGroup pai
  size={4}                       // largura/altura em px do handle
  hitArea={12}                   // área de clique total (maior que visual)
  disabled={false}
  className="custom-handle"

  // Visual
  showDragIndicator              // mostra dots/linhas no handle
  indicatorStyle="dots"          // 'dots' | 'lines' | 'none'

  // Keyboard
  // Alt+← → reduz painel esquerdo 10px
  // Alt+→ → aumenta painel esquerdo 10px
  keyboardStep={10}              // px por pressão de tecla
  keyboardStepLarge={50}         // px com Shift
/>
```

**Tokens visuais do handle:**
```css
--panel-handle-width:          4px;
--panel-handle-color:          var(--color-border);
--panel-handle-hover-color:    var(--color-primary);
--panel-handle-active-color:   var(--color-primary);
--panel-handle-indicator-color:var(--color-text-muted);
--panel-handle-transition:     var(--duration-fast) var(--easing-default);
```

### 31.4 Comportamentos

**Colapso:**
```tsx
// Via prop collapsible — duplo clique no handle colapsa o painel
// Pode ser controlado externamente

const panelRef = useRef<PanelHandle>(null);

// Colapsar programaticamente
panelRef.current?.collapse();
panelRef.current?.expand();
panelRef.current?.toggle();

// Redimensionar programaticamente
panelRef.current?.resize(30);  // 30% do espaço disponível

<Panel ref={panelRef} ... />
```

**Snap:**
```tsx
<Panel
  snapPoints={[20, 33, 50]}     // "encaixa" nestes pontos ao arrastar perto
  snapThreshold={5}             // % de proximidade para activar snap
/>
```

**Overflow:**
```tsx
<Panel overflow="auto">         // 'hidden' (default) | 'auto' | 'scroll' | 'visible'
  {/* conteúdo mais longo que o painel terá scroll interno */}
</Panel>
```

### 31.5 Persistência de tamanhos

O `stateKey` no `WorkspaceLayout` persiste o estado de cada painel automaticamente no `localStorage`. Os tamanhos são restaurados na próxima sessão.

```typescript
// Formato guardado:
// localStorage["mylib-workspace-main-workspace"] = {
//   "sidebar":  20,
//   "main":     70,
//   "bottom":   30,
//   "right":    25,
// }

// Reset programático:
workspaceRef.current?.resetLayout();
```

### 31.6 Keyboard — atalhos de redimensionamento de painéis

| Tecla | Acção |
|---|---|
| `Alt+←` | Reduz painel activo (horizontal) |
| `Alt+→` | Aumenta painel activo (horizontal) |
| `Alt+↑` | Reduz painel activo (vertical) |
| `Alt+↓` | Aumenta painel activo (vertical) |
| `Shift+Alt+←/→/↑/↓` | Passo maior (5×) |
| Duplo clique no handle | Colapsar / expandir |
| `Alt+0` | Reset ao tamanho padrão |

### 31.7 Variantes de layout prontas

A biblioteca inclui presets de layout frequentes, configuráveis via `WorkspaceLayout.preset`:

```tsx
// IDE — sidebar + editor + terminal
<WorkspaceLayout preset="ide" stateKey="ide-layout">
  <WorkspaceLayout.Sidebar>  <FileExplorer /> </WorkspaceLayout.Sidebar>
  <WorkspaceLayout.Main>     <CodeEditor />   </WorkspaceLayout.Main>
  <WorkspaceLayout.Bottom>   <Terminal />     </WorkspaceLayout.Bottom>
</WorkspaceLayout>

// Dashboard — nav lateral + conteúdo + painel detalhe
<WorkspaceLayout preset="dashboard" stateKey="dash-layout">
  <WorkspaceLayout.Nav>      <Sidebar />      </WorkspaceLayout.Nav>
  <WorkspaceLayout.Main>     <DataTable />    </WorkspaceLayout.Main>
  <WorkspaceLayout.Detail>   <ItemDetail />   </WorkspaceLayout.Detail>
</WorkspaceLayout>

// Split — dois painéis lado a lado com proporção livre
<WorkspaceLayout preset="split" stateKey="split-layout">
  <WorkspaceLayout.Left>     <ListPanel />    </WorkspaceLayout.Left>
  <WorkspaceLayout.Right>    <DetailPanel />  </WorkspaceLayout.Right>
</WorkspaceLayout>

// Tripartido — editor + preview + console
<WorkspaceLayout preset="triple" stateKey="triple-layout">
  <WorkspaceLayout.A>        <Editor />       </WorkspaceLayout.A>
  <WorkspaceLayout.B>        <Preview />      </WorkspaceLayout.B>
  <WorkspaceLayout.C>        <Console />      </WorkspaceLayout.C>
</WorkspaceLayout>
```

### 31.8 Responsividade do WorkspaceLayout

| Breakpoint | Comportamento |
|---|---|
| `2xl` / `xl` | Todos os painéis visíveis |
| `lg` | Painel direito colapsa automaticamente |
| `md` | Painel esquerdo colapsa para modo ícones, painel direito oculto |
| `sm` | Layout de coluna única; painéis laterais tornam-se Drawers activáveis por botão |

```tsx
<WorkspaceLayout
  responsiveCollapse={{
    right:  'lg',    // colapsa em lg e abaixo
    left:   'md',    // colapsa em md e abaixo
    bottom: 'sm',    // oculta em sm
  }}
/>
```

### 31.9 Angular — PanelLayout

```html
<ml-workspace-layout stateKey="main" preset="dashboard">
  <ml-panel id="nav" [defaultSize]="20" [minSize]="5" [collapsible]="true">
    <ml-sidebar [items]="navItems" />
  </ml-panel>

  <ml-panel-resize-handle />

  <ml-panel id="main" [defaultSize]="80" [minSize]="30">
    <router-outlet />
  </ml-panel>
</ml-workspace-layout>
```

```typescript
// Acesso programático
@ViewChild('mainPanel') mainPanel: PanelComponent;

this.mainPanel.collapse();
this.mainPanel.resize(60);
```

### 31.10 Blazor — WorkspaceLayout

```razor
<MlWorkspaceLayout StateKey="main-layout" Preset="WorkspacePreset.Dashboard">

    <MlPanel Id="sidebar" DefaultSize="20" MinSize="5" Collapsible="true"
             OnCollapse="HandleSidebarCollapse">
        <MlSidebar Items="@navItems" Collapsed="@sidebarCollapsed" />
    </MlPanel>

    <MlPanelResizeHandle />

    <MlPanel Id="main" DefaultSize="80" MinSize="30" Overflow="PanelOverflow.Auto">
        @Body
    </MlPanel>

</MlWorkspaceLayout>

@code {
    [Inject] IWorkspaceLayoutService LayoutService { get; set; } = default!;

    async Task CollapseAll() =>
        await LayoutService.CollapseAsync("sidebar");

    async Task ResetLayout() =>
        await LayoutService.ResetAsync("main-layout");
}
```

### 31.11 Tokens do WorkspaceLayout

```css
/* Handle */
--workspace-handle-size:        4px;
--workspace-handle-color:       transparent;
--workspace-handle-hover-color: var(--color-primary);
--workspace-handle-hit-area:    12px;

/* Painel */
--workspace-panel-bg:           var(--color-surface);
--workspace-panel-border:       var(--color-border);

/* Transições de colapso */
--workspace-collapse-duration:  var(--duration-normal);
--workspace-collapse-easing:    var(--easing-default);

/* Overlay de resize activo */
--workspace-resize-overlay-bg:  rgba(0,0,0,0);  /* transparente por padrão */
```

---

## 31bis. AppShell — Estrutura Base de Aplicação

Para além do WorkspaceLayout flexível, a biblioteca oferece um `AppShell` — a estrutura fixa de uma aplicação típica.

```tsx
<AppShell
  navbar={<Navbar />}            // barra superior fixa
  sidebar={<Sidebar />}          // painel lateral esquerdo
  aside={<RightPanel />}         // painel lateral direito (opcional)
  footer={<Footer />}            // rodapé fixo (opcional)
  header={<PageHeader />}        // cabeçalho da área de conteúdo
  padding="md"                   // padding interno do conteúdo
  withBorder                     // borda entre navbar e conteúdo
>
  {/* Conteúdo principal — cresce para preencher tudo */}
  <router-outlet />
</AppShell>
```

**Comportamento de preenchimento:**

```
┌────────────────────────────────────┐  ← viewport 100vh
│  Navbar (altura fixa)              │
├──────────┬─────────────────────────┤
│          │  PageHeader             │
│ Sidebar  ├─────────────────────────┤
│ (fixa)   │                         │
│          │   Main (flex: 1)        │  ← cresce para preencher
│          │   scroll interno        │     tudo entre navbar e footer
│          │                         │
│          ├─────────────────────────┤
│          │  Footer (opcional)      │
└──────────┴─────────────────────────┘
```

A área `Main` ocupa exactamente o espaço disponível entre a Navbar e o Footer — sem overflow no body, scroll interno no conteúdo. Componentes dentro do Main com `fill` expandem para preencher o Main.

```css
/* AppShell internamente */
.ml-app-shell {
  display: grid;
  grid-template-rows: auto 1fr auto;  /* navbar | main | footer */
  grid-template-columns: auto 1fr auto; /* sidebar | main | aside */
  height: 100dvh;                     /* viewport dinâmico (exclui barra browser mobile) */
  overflow: hidden;
}

.ml-app-shell__main {
  overflow: auto;    /* scroll no conteúdo, não na página */
  min-height: 0;
  min-width: 0;
}
```

**Por que `100dvh` e não `100vh`?**
Em mobile, `100vh` inclui a barra de endereço do browser — o layout fica "alto demais". `100dvh` (dynamic viewport height) ajusta-se à altura real disponível, excluindo barras do sistema operativo e do browser.

---

## 32. CLI — Sistema de Templates e Scaffold

### 32.1 Filosofia

O CLI resolve um problema concreto: **não ter de montar uma tela do zero nem procurar exemplos**. Corres um comando, a tela aparece no projecto, já ligada ao router, já a usar os tokens do tema, já a respeitar os ficheiros de configuração (`security.config`, `shortcuts.config`, `navigation.config`).

Sem IA. Sem geração dinâmica. Templates versionados, auditáveis, deterministas — corres o mesmo comando hoje ou daqui a seis meses e obtens exactamente o mesmo resultado.

```
O template sabe o que o projecto espera encontrar.
O projecto sabe o que o template vai criar.
```

### 32.2 Instalação e actualização do CLI

```bash
npm install -g @mylib/cli        # instalar globalmente
mylib --version                  # verificar versão
mylib update                     # actualizar CLI + catálogo de templates
mylib cache clear                # limpar cache local de templates
```

---

### 32.3 Comandos principais

#### `mylib list`

```bash
# Listar telas disponíveis
mylib list screens
mylib list screens --framework react
mylib list screens --category data
mylib list screens --tag calendar

# Listar projectos completos
mylib list projects

# Listar todos os templates (telas + projectos + componentes)
mylib list all

# Formato de saída
mylib list screens --format table   # tabela (default)
mylib list screens --format json    # JSON (para tooling)
```

Exemplo de output de `mylib list screens`:

```
┌──────────────────────┬──────────────┬─────────────────────────────────────────┬──────────┐
│ Nome                 │ Categoria    │ Descrição                               │ Tags     │
├──────────────────────┼──────────────┼─────────────────────────────────────────┼──────────┤
│ agenda               │ scheduling   │ Calendário mensal + lista de eventos     │ calendar │
│ kanban               │ productivity │ Board Kanban com colunas configuráveis   │ kanban   │
│ dashboard            │ analytics    │ Dashboard com charts, stats e tabela     │ charts   │
│ file-manager         │ files        │ Explorador de ficheiros completo         │ files    │
│ data-table           │ data         │ Tabela com filtros, sort e detail panel  │ table    │
│ gantt                │ scheduling   │ Gráfico de Gantt com dependências        │ gantt    │
│ login                │ auth         │ Login com email + password + OAuth       │ auth     │
│ register             │ auth         │ Registo com validação e confirmação      │ auth     │
│ forgot-password      │ auth         │ Recuperação de palavra-passe             │ auth     │
│ settings             │ profile      │ Definições em tabs (perfil, segurança…)  │ forms    │
│ profile              │ profile      │ Página de perfil de utilizador           │ profile  │
│ inbox                │ messaging    │ Caixa de entrada com lista + detalhe     │ messages │
│ chat                 │ messaging    │ Interface de chat com histórico          │ messages │
│ crud-list            │ data         │ Lista CRUD genérica (tela + modal + form)│ table    │
│ wizard               │ forms        │ Formulário multi-step com validação      │ forms    │
│ onboarding           │ ux           │ Fluxo de onboarding passo a passo        │ ux       │
│ 404                  │ errors       │ Página de erro 404                       │ error    │
│ error                │ errors       │ Página de erro genérica                  │ error    │
│ maintenance          │ errors       │ Página de manutenção                     │ error    │
│ pricing              │ marketing    │ Página de preços com tabela de planos    │ landing  │
│ landing              │ marketing    │ Landing page completa (hero + features…) │ landing  │
│ blog-list            │ content      │ Lista de artigos com filtro              │ content  │
│ blog-post            │ content      │ Artigo com TOC lateral e partilha        │ content  │
│ invoice              │ finance      │ Visualizador de factura com exportação   │ finance  │
│ report               │ analytics    │ Relatório com gráficos e exportação      │ charts   │
└──────────────────────┴──────────────┴─────────────────────────────────────────┴──────────┘

25 telas disponíveis. Use "mylib info screen <nome>" para detalhes.
```

---

#### `mylib info`

```bash
# Ver detalhes de uma tela antes de instalar
mylib info screen agenda
mylib info project saas-dashboard
```

Output de `mylib info screen agenda`:

```
📅  agenda  v1.3.0

Descrição:   Tela de agenda com vista mensal, semanal e diária.
             Lista de eventos lateral com detalhe ao clicar.
             Suporta criação, edição e eliminação de eventos.

Frameworks:  React ✓   Angular ✓   Blazor ✓

Componentes usados:
  - Calendar (vista mensal/semanal/diária)
  - Drawer (detalhe de evento)
  - Modal (criação/edição de evento)
  - DatePicker (selecção de data no form)
  - ColorPicker (cor da categoria)
  - Badge (tipo/categoria do evento)
  - ContextMenu (editar/apagar ao right-click)
  - Skeleton (loading state)
  - EmptyState (sem eventos no período)

Ficheiros criados (React):
  src/screens/agenda/
    ├── AgendaScreen.tsx       (componente raiz)
    ├── AgendaScreen.test.tsx  (testes Vitest + RTL)
    ├── components/
    │   ├── EventForm.tsx
    │   ├── EventDetail.tsx
    │   └── CalendarToolbar.tsx
    ├── hooks/
    │   └── useAgendaEvents.ts (hook de dados — ligar à tua API)
    ├── types.ts
    └── index.ts

Integração automática:
  ✓ Rota adicionada ao router (configurável)
  ✓ Link de navegação adicionado à Navbar
  ✓ Shortcuts registados no shortcuts.config
  ✓ Tipos TypeScript exportados

Dependências peer (já instaladas se usas @mylib/react):
  Nenhuma adicional.

Autor:  @mylib/team
Licença: MIT
```

---

#### `mylib add screen`

```bash
# Sintaxe base
mylib add screen <nome-template> [opções]

# Exemplos
mylib add screen agenda
mylib add screen agenda --name "Minha Agenda"      # nome customizado
mylib add screen agenda --path src/pages/agenda    # caminho customizado
mylib add screen agenda --no-route                 # não adiciona ao router
mylib add screen agenda --no-nav                   # não adiciona à navbar
mylib add screen agenda --framework angular        # forçar framework (auto-detect)
mylib add screen agenda --dry-run                  # mostrar o que seria criado sem criar

# Múltiplas telas de uma vez
mylib add screen login register forgot-password

# A partir de uma lista num ficheiro
mylib add screen --from screens.list.txt
```

**Fluxo do comando:**

```
$ mylib add screen agenda

🔍 Detectando framework... React ✓
📦 Verificando versão do template... v1.3.0 ✓
📂 Destino: src/screens/agenda/

Ficheiros a criar:
  + src/screens/agenda/AgendaScreen.tsx
  + src/screens/agenda/AgendaScreen.test.tsx
  + src/screens/agenda/components/EventForm.tsx
  + src/screens/agenda/components/EventDetail.tsx
  + src/screens/agenda/components/CalendarToolbar.tsx
  + src/screens/agenda/hooks/useAgendaEvents.ts
  + src/screens/agenda/types.ts
  + src/screens/agenda/index.ts

Modificações em ficheiros existentes:
  ~ src/router.tsx           → adicionar rota /agenda
  ~ src/components/Navbar/navItems.ts → adicionar item "Agenda"
  ~ src/config/shortcuts.config.ts    → registar atalhos da tela

? Continuar? (Y/n) Y

✅ src/screens/agenda/AgendaScreen.tsx criado
✅ src/screens/agenda/AgendaScreen.test.tsx criado
✅ src/screens/agenda/components/EventForm.tsx criado
✅ src/screens/agenda/components/EventDetail.tsx criado
✅ src/screens/agenda/components/CalendarToolbar.tsx criado
✅ src/screens/agenda/hooks/useAgendaEvents.ts criado
✅ src/screens/agenda/types.ts criado
✅ src/screens/agenda/index.ts criado
✅ src/router.tsx actualizado
✅ src/components/Navbar/navItems.ts actualizado
✅ src/config/shortcuts.config.ts actualizado

✨ Tela "agenda" instalada com sucesso!

Próximos passos:
  1. Ligar os dados reais em src/screens/agenda/hooks/useAgendaEvents.ts
  2. Ajustar as rotas se necessário em src/router.tsx
  3. Correr os testes: pnpm test src/screens/agenda
  4. Ver a tela: http://localhost:5173/agenda
```

---

#### `mylib add project`

Cria um projecto completo com múltiplas telas, layout, router, configurações e providers já montados.

```bash
# Listar projectos disponíveis
mylib list projects
```

```
┌──────────────────────┬──────────────────────────────────────────────────────┐
│ Nome                 │ Descrição                                            │
├──────────────────────┼──────────────────────────────────────────────────────┤
│ saas-dashboard       │ Dashboard SaaS completo (auth, tabelas, settings)    │
│ admin-panel          │ Painel de administração (utilizadores, roles, logs)  │
│ crm                  │ CRM básico (contacts, pipeline, agenda, reports)     │
│ landing-site         │ Site institucional (hero, features, pricing, blog)   │
│ project-manager      │ Gestão de projectos (kanban, gantt, equipa, agenda)  │
│ ecommerce-admin      │ Back-office e-commerce (produtos, encomendas, stock) │
│ docs-site            │ Site de documentação com sidebar e search            │
│ blank                │ Projecto em branco com apenas layout e configurações │
└──────────────────────┴──────────────────────────────────────────────────────┘
```

```bash
# Criar projecto novo
mylib add project saas-dashboard --name "MeuApp" --framework react

# Criar dentro de uma pasta existente (adiciona ao projecto actual)
mylib add project saas-dashboard --into ./src --no-install

# Com opções de customização
mylib add project crm \
  --name "MyCRM" \
  --framework angular \
  --theme dark \
  --locale pt-PT \
  --include "contacts,agenda,kanban" \  # só estas telas
  --exclude "reports"                    # excluir esta
```

Output de `mylib info project saas-dashboard`:

```
📊  saas-dashboard  v2.1.0

Telas incluídas (12):
  dashboard    login         register      forgot-password
  settings     profile       data-table    crud-list
  report       onboarding    404           error

Layout:
  AppShell com Navbar + Sidebar + WorkspaceLayout
  Dark mode toggle
  Notificações
  Busca global (Ctrl+K)

Configurações incluídas:
  security.config.ts   shortcuts.config.ts
  navigation.config.ts theme.config.ts
  i18n/ (pt-PT, en-US)

Providers configurados:
  ThemeProvider  ToastProvider  DndProvider
  AuthProvider (placeholder — ligar à tua auth)

Estrutura criada:
  src/
    screens/         (12 telas)
    components/      (Navbar, Sidebar, AppShell)
    config/          (security, shortcuts, navigation, theme)
    hooks/           (useAuth, useCurrentUser, usePermissions)
    providers/       (ThemeProvider, AuthProvider)
    router.tsx
    i18n/
    types/
```

---

#### `mylib add component`

Para criar um componente personalizado seguindo as convenções da biblioteca.

```bash
# Componente simples
mylib add component ProductCard

# Componente com sub-componentes
mylib add component DataPanel --with-header --with-footer

# Componente com variantes
mylib add component StatusBadge --variants "pending,active,blocked,archived"

# Componente de formulário (integra ControlValueAccessor / RHF)
mylib add component PhoneInput --type form-field

# Para um framework específico
mylib add component ProductCard --framework blazor
```

Cria:
```
src/components/ProductCard/
  ├── ProductCard.tsx           (componente)
  ├── ProductCard.test.tsx      (testes)
  ├── ProductCard.stories.tsx   (Storybook story)
  ├── ProductCard.types.ts      (tipos TypeScript)
  └── index.ts
```

---

#### `mylib add theme`

```bash
# Criar um tema personalizado baseado num preset
mylib add theme --name corporate --base default
mylib add theme --name corporate --base dark

# A partir de tokens Figma (via Figma Token Studio)
mylib add theme --from-figma --token <figma-token> --file <file-key>

# Resultado
src/config/themes/corporate.css    # CSS vars sobrepostos
src/config/themes/corporate.ts     # objecto de tema para ThemeProvider
```

---

#### Outros comandos úteis

```bash
# Ver o que um template vai alterar sem alterar nada
mylib add screen kanban --dry-run

# Remover uma tela instalada (apaga ficheiros + desfaz integrações)
mylib remove screen agenda

# Actualizar uma tela para a versão mais recente do template
mylib update screen agenda

# Ver diferenças entre versão instalada e nova versão do template
mylib diff screen agenda

# Listar telas instaladas no projecto actual
mylib list installed

# Verificar se todas as telas instaladas estão actualizadas
mylib check updates

# Exportar configuração do projecto (para reinstalar noutro projecto)
mylib export config > mylib.project.json

# Importar configuração (instala as mesmas telas e configurações)
mylib import config mylib.project.json
```

---

### 32.4 Como o CLI detecta o projecto

Quando corres `mylib add screen agenda`, o CLI:

```
1. Procura mylib.config.json na raiz
   → se não existir, cria com as opções detectadas

2. Detecta o framework
   → package.json: "react" → React
   → package.json: "@angular/core" → Angular
   → *.csproj com Blazor → Blazor

3. Detecta o router
   → React: react-router-dom, TanStack Router, Next.js, Remix
   → Angular: RouterModule
   → Blazor: AppRouteView / Router component

4. Detecta os ficheiros de configuração
   → Procura src/config/shortcuts.config.ts (ou equivalente)
   → Se não existir, cria automaticamente

5. Detecta o ficheiro de rotas
   → React: src/router.tsx, src/App.tsx, src/routes/index.ts
   → Angular: app.routes.ts
   → Blazor: App.razor

6. Verifica conflitos (ficheiros já existentes)
   → Avisa antes de sobrescrever
   → Oferece modo --merge para tentar fundir

7. Instala o template com os caminhos reais do projecto
```

---

### 32.5 `mylib.config.json` — ficheiro de projecto

Criado automaticamente pelo CLI na primeira utilização. Guarda as opções do projecto para que todos os comandos subsequentes usem os mesmos caminhos.

```json
{
  "$schema": "https://mylib.dev/schema/config/v1.json",
  "version": "1.0",

  "framework": "react",
  "language": "typescript",

  "paths": {
    "screens":    "src/screens",
    "components": "src/components",
    "config":     "src/config",
    "router":     "src/router.tsx",
    "navItems":   "src/components/Navbar/navItems.ts",
    "styles":     "src/styles"
  },

  "router": {
    "type":          "react-router-dom",
    "version":       "6",
    "routeImport":   "lazy",
    "layoutWrapper": "AppLayout"
  },

  "defaults": {
    "theme":    "default",
    "locale":   "pt-PT",
    "detailMode": "drawer"
  },

  "installed": [
    { "type": "screen", "name": "agenda",    "version": "1.3.0", "path": "src/screens/agenda" },
    { "type": "screen", "name": "dashboard", "version": "2.0.1", "path": "src/screens/dashboard" },
    { "type": "screen", "name": "settings",  "version": "1.1.0", "path": "src/screens/settings" }
  ]
}
```

---

### 32.6 Anatomia de um template de tela

Cada template é um directório versionado no registo de templates da biblioteca.

```
templates/
  screens/
    agenda/
      v1.3.0/
        meta.json              ← metadados, dependências, integrações
        react/
          AgendaScreen.tsx
          AgendaScreen.test.tsx
          components/
          hooks/
            useAgendaEvents.ts ← contém TODO: ligar à API
          types.ts
          index.ts
        angular/
          agenda.component.ts
          agenda.component.html
          agenda.component.spec.ts
          agenda.module.ts
          ...
        blazor/
          Agenda.razor
          Agenda.razor.css
          Agenda.razor.cs
          AgendaTests.cs
        integrations/
          router.react.patch      ← patch para adicionar a rota
          router.angular.patch
          router.blazor.patch
          navItems.patch          ← patch para adicionar à navbar
          shortcuts.patch         ← patch para registar atalhos
```

**`meta.json`** de um template:

```json
{
  "name": "agenda",
  "version": "1.3.0",
  "description": "Tela de agenda com vistas mensal, semanal e diária",
  "category": "scheduling",
  "tags": ["calendar", "events", "scheduling"],

  "frameworks": ["react", "angular", "blazor"],
  "minLibVersion": "1.2.0",

  "components": [
    "Calendar", "Drawer", "Modal", "DatePicker",
    "ColorPicker", "Badge", "ContextMenu", "Skeleton", "EmptyState"
  ],

  "dataHooks": [
    {
      "file": "hooks/useAgendaEvents.ts",
      "description": "Buscar, criar, editar e apagar eventos",
      "interface": "AgendaEventsHook",
      "todos": [
        "Substituir mockEvents pela chamada à tua API",
        "Implementar createEvent, updateEvent, deleteEvent"
      ]
    }
  ],

  "integrations": {
    "router": {
      "path": "/agenda",
      "name": "Agenda",
      "lazy": true
    },
    "navbar": {
      "label": "Agenda",
      "icon": "calendar",
      "order": 3
    },
    "shortcuts": {
      "openAgenda": { "keys": ["Ctrl+Shift+A"], "description": "Abrir Agenda" }
    }
  },

  "options": [
    {
      "key": "defaultView",
      "type": "select",
      "options": ["month", "week", "day"],
      "default": "month",
      "description": "Vista inicial do calendário"
    },
    {
      "key": "locale",
      "type": "string",
      "default": "auto",
      "description": "Locale para nomes de dias/meses (auto = herda do i18n.config)"
    }
  ]
}
```

---

### 32.7 O que o template assume encontrar no projecto

Para se integrar automaticamente, o template assume que o projecto segue as convenções da biblioteca. Se não seguir, o CLI avisa e oferece integração manual.

| O que o template precisa | O que acontece se não existir |
|---|---|
| `mylib.config.json` | Criado automaticamente |
| `src/config/shortcuts.config.ts` | Criado com defaults |
| `src/config/navigation.config.ts` | Criado com defaults |
| `src/router.tsx` (ou equivalente) | CLI pergunta o caminho |
| `src/components/Navbar/navItems.ts` | CLI pergunta o caminho |
| `ThemeProvider` no root | Aviso; template funciona sem ele |
| `ToastProvider` no root | Aviso; toasts silenciosos sem ele |

---

### 32.8 Integração manual (quando o projecto é não-standard)

```bash
# O CLI detectou que o teu router não é o padrão — modo manual
mylib add screen agenda --no-auto-integrate

# Resultado: cria os ficheiros da tela mas não toca em nada existente
# No final mostra o que tens de fazer manualmente:

📋 Integração manual necessária:

1. Adicionar a rota ao teu router:
   import { AgendaScreen } from './screens/agenda';
   { path: '/agenda', element: <AgendaScreen /> }

2. Adicionar à tua navegação:
   { label: 'Agenda', href: '/agenda', icon: 'calendar' }

3. Registar atalhos (opcional):
   // No teu shortcuts.config.ts:
   openAgenda: { keys: ['Ctrl+Shift+A'], description: 'Abrir Agenda' }
```

---

### 32.9 Criar e publicar templates próprios

```bash
# Criar um template a partir de uma tela existente no projecto
mylib create template --from src/screens/my-custom-screen --name my-screen

# Validar o template
mylib validate template ./templates/my-screen

# Publicar no registo privado da organização
mylib publish template ./templates/my-screen --registry https://registry.mycompany.com

# Usar o registo privado em todos os comandos
# mylib.config.json
{
  "registry": "https://registry.mycompany.com",
  "registryFallback": "https://registry.mylib.dev"
}
```

---

### 32.10 Modos de execução

| Flag | Comportamento |
|---|---|
| `--dry-run` | Mostra o que seria criado/alterado sem fazer nada |
| `--yes` / `-y` | Responde "sim" a todas as confirmações |
| `--no-route` | Não adiciona rota ao router |
| `--no-nav` | Não adiciona à navbar |
| `--no-shortcuts` | Não regista atalhos |
| `--no-tests` | Não cria ficheiros de teste |
| `--no-stories` | Não cria Storybook stories |
| `--force` | Sobrescreve ficheiros existentes sem confirmação |
| `--verbose` | Mostra cada passo detalhado |
| `--offline` | Usa cache local (não vai buscar ao registo) |
| `--framework` | Forçar framework (`react`, `angular`, `blazor`) |
| `--path` | Destino personalizado |
| `--name` | Nome customizado para o componente/tela gerado |

---

## 32bis. Fluxo completo — exemplo prático

```bash
# Projecto React novo + projecto completo CRM
npx create-vite@latest my-crm --template react-ts
cd my-crm
npm install @mylib/react @mylib/tokens

# Inicializar o CLI no projecto
mylib init
# → cria mylib.config.json, detecta framework, define paths

# Instalar o template de projecto CRM (telas + layout)
mylib add project crm --include "contacts,agenda,kanban,settings,login"
# → cria 5 telas + AppShell + router + providers + configurações

# Adicionar uma tela extra depois
mylib add screen invoice
# → integra automaticamente ao router e navbar

# Ver tudo instalado
mylib list installed

# Correr
npm run dev
# → http://localhost:5173 com o CRM completo funcional
# → dados mockados em cada hook useXxx — ligar à API real quando pronto

# Ligar dados reais (editar apenas os hooks gerados)
# src/screens/contacts/hooks/useContacts.ts
# src/screens/agenda/hooks/useAgendaEvents.ts
# Os componentes e telas não precisam de alterações
```

**Resultado em < 5 minutos:** projecto com 5 telas integradas, router configurado, navbar com links, atalhos de teclado registados, tema aplicado, testes gerados, Storybook stories criadas — sem tocar em IA, sem montar nada do zero.

---

## 33. Glossário

| Termo | Definição |
|---|---|
| **Token** | Unidade atómica de design (cor, espaçamento, duração) |
| **Primitivo** | Token raw sem semântica (`blue-500`) |
| **Semântico** | Token com significado de uso (`--color-primary`) |
| **Preset** | Conjunto de tokens sobrepostos que formam um tema completo |
| **CSS isolation** | Mecanismo Blazor que restringe estilos ao componente declarante |
| **Razor Class Library** | Projecto .NET que empacota componentes Blazor para distribuição via NuGet |
| **DnD** | Drag and Drop |
| **Headless** | Componente com lógica e acessibilidade mas sem estilos impostos |
| **Compound Component** | Padrão React onde um componente pai expõe sub-componentes via `.` (e.g. `<Modal.Header>`) |
| **CascadingParameter** | Mecanismo Blazor para passar dados implicitamente pela árvore de componentes |
| **ControlValueAccessor** | Interface Angular para integrar componentes custom com `FormControl` |
| **Virtual scroll** | Renderização apenas dos items visíveis no viewport de uma lista longa |
| **Optimistic update** | Actualizar a UI antes de confirmar com o servidor |
| **Error boundary** | Componente que captura erros de renderização e mostra fallback |
| **Focus trap** | Restrição do foco de teclado a um contexto (ex: modal aberto) |
| **DTCG** | Design Token Community Group — formato padrão para tokens W3C |
| **Style Dictionary** | Ferramenta que transforma tokens JSON em múltiplos outputs (CSS, SCSS, TS, C#) |
| **Changeset** | Descrição de mudança que alimenta o CHANGELOG e controla a versão semântica |
| **RCL** | Razor Class Library |
| **WIP limit** | Work In Progress limit — número máximo de cards por coluna no Kanban |
| **Swimlane** | Divisão horizontal do board Kanban por grupo (ex: por equipa) |
| **Critical path** | Sequência de tarefas num Gantt que determina a duração mínima do projecto |
| **i18n** | Internacionalização — suporte a múltiplos idiomas e regiões |
| **RTL** | Right-to-Left — suporte a idiomas que se escrevem da direita para a esquerda |
| **WCAG** | Web Content Accessibility Guidelines |
| **ARIA** | Accessible Rich Internet Applications — atributos HTML para acessibilidade |
| **CSP** | Content Security Policy — header HTTP que restringe recursos carregáveis |
| **XSS** | Cross-Site Scripting — injecção de código malicioso via input não sanitizado |
| **DOMPurify** | Biblioteca de sanitização de HTML que remove código malicioso |
| **Magic bytes** | Bytes iniciais de um ficheiro que identificam o seu tipo real (independente da extensão) |

---

*MyLib Design System · Especificação Completa · Versão 1.0*
*Novembro 2026 · 3600+ linhas · Cobre React, Angular e Blazor*
