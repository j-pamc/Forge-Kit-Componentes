import parser from '@typescript-eslint/parser';
import reactHooks from 'eslint-plugin-react-hooks';

/**
 * Only the two classic rules of hooks: the compiler checks the rest of the code. A dependency left out on purpose
 * needs an `eslint-disable-next-line` with its reason after `--`, and a suppression that hides nothing is an error.
 */
export default [
  { ignores: ['**/dist/**', '**/.next/**', '**/node_modules/**', 'storybook-static/**'] },
  {
    files: ['packages/*/src/**/*.{ts,tsx}', 'apps/*/{app,components,lib}/**/*.{ts,tsx}', 'templates/**/*.{ts,tsx}'],
    languageOptions: { parser, parserOptions: { ecmaFeatures: { jsx: true } } },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    plugins: { 'react-hooks': reactHooks },
    rules: { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'error' }
  }
];
