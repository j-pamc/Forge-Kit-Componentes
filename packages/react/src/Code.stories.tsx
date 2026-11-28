import type { Meta, StoryObj } from '@storybook/react-vite';
import { Code } from './Code';

const meta = {
  title: 'Foundations/Code',
  component: Code,
  tags: ['autodocs'],
  args: { children: 'npm run build' }
} satisfies Meta<typeof Code>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A block with syntax highlighting and a language label, no file name. */
export const Block: Story = {
  args: {
    block: true,
    language: 'tsx',
    copy: true,
    children:
      "import { Button } from '@forgekc/react';\n\nexport function Save({ onSave }: { onSave: () => void }) {\n  return (\n    <Button variant=\"primary\" onClick={onSave}>\n      Save\n    </Button>\n  );\n}"
  }
};

/** Inline code inside a sentence; no token stream is built. */
export const Inline: Story = {
  args: { children: 'npm install' }
};

/** A file name in the header replaces the language label. */
export const WithFileName: Story = {
  args: {
    block: true,
    language: 'tsx',
    title: 'app/layout.tsx',
    copy: true,
    children:
      "import { ForgeKCProvider } from '@forgekc/react';\n\nexport default function RootLayout({ children }: { children: React.ReactNode }) {\n  return <ForgeKCProvider locale=\"en\">{children}</ForgeKCProvider>;\n}"
  }
};

/** The Copy button is announced through a live region. */
export const WithCopy: Story = {
  args: { block: true, language: 'bash', title: 'Terminal', copy: true }
};

/** A window bar with decorative dots, the title and Copy. */
export const WindowFrame: Story = {
  args: {
    block: true,
    language: 'tsx',
    title: 'Counter.tsx',
    copy: true,
    frame: 'window',
    children:
      "import { Button } from '@forgekc/react';\n\nexport function Counter() {\n  return <Button>Count</Button>;\n}"
  }
};

/** Long lines scroll horizontally by default. */
export const Scrollable: Story = {
  args: {
    block: true,
    language: 'bash',
    title: 'Terminal',
    copy: true,
    children: 'pnpm --filter @forgekc/react exec vitest run --reporter verbose --testNamePattern "Code block variant"'
  }
};

/** Long lines wrap instead of scrolling horizontally. */
export const Wrapped: Story = {
  args: {
    block: true,
    language: 'css',
    title: 'card.css',
    copy: true,
    lineNumbers: true,
    wrap: true,
    children:
      '.fkc-card {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));\n  gap: var(--fkc-card-gap);\n}'
  }
};

/** Several snippets switched with the library Tabs look, for example install commands. */
export const Tabs: Story = {
  args: {
    block: true,
    copy: true,
    tabs: [
      { label: 'npm', language: 'bash', code: 'npm install @forgekc/react @forgekc/styles' },
      { label: 'pnpm', language: 'bash', code: 'pnpm add @forgekc/react @forgekc/styles' },
      { label: 'yarn', language: 'bash', code: 'yarn add @forgekc/react @forgekc/styles' }
    ]
  }
};

/** Tabs with a file name per snippet inside a window frame. */
export const TabsWithFiles: Story = {
  args: {
    block: true,
    copy: true,
    frame: 'window',
    tabs: [
      {
        label: 'TSX',
        language: 'tsx',
        title: 'App.tsx',
        code: "import { Card } from '@forgekc/react';\n\nexport function App() {\n  return <Card>Hello</Card>;\n}"
      },
      {
        label: 'CSS',
        language: 'css',
        title: 'app.css',
        code: '.app {\n  display: grid;\n  gap: var(--fkc-space-4);\n}'
      }
    ]
  }
};

/** Per-instance text overrides for the Copy button. */
export const CustomTexts: Story = {
  args: {
    block: true,
    language: 'json',
    title: 'package.json',
    copy: true,
    texts: { copy: 'Copy snippet', copied: 'Copied!' }
  }
};

/** Unknown languages render as plain text without a language label. */
export const UnknownLanguage: Story = {
  args: { block: true, language: 'ini', title: 'settings.ini', children: '[workspace]\nname=Apollo' }
};

/** A non-copied gutter plus highlighted lines. */
export const LineNumbersAndHighlight: Story = {
  args: {
    block: true,
    language: 'tsx',
    title: 'App.tsx',
    copy: true,
    lineNumbers: true,
    highlight: [2, 4],
    children:
      "import { Button } from '@forgekc/react';\n\nexport function App() {\n  return <Button variant=\"primary\">Save</Button>;\n}"
  }
};

/** A titled, numbered block with the lines that matter highlighted. */
export const Realistic: Story = {
  args: {
    block: true,
    language: 'ts',
    title: 'approve-expense.ts',
    copy: true,
    lineNumbers: true,
    highlight: [3, 5],
    children:
      'export async function approveExpense(id: string) {\n  const expense = await repo.find(id);\n  if (expense.amount > 1000) return requireManager(expense);\n  await payments.charge(expense);\n  return markApproved(expense);\n}'
  }
};
