import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import ts from 'typescript-eslint';

export default ts.config(
  {
    ignores: [
      'dist',
      'dist-perf',
      'storybook-static',
      'coverage',
      'playwright-report',
      'test-results',
      'examples',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [ts.configs.recommendedTypeChecked],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  { files: ['src/**/*.{ts,tsx}'], ...reactHooks.configs.flat.recommended },
  {
    // O domínio de cor não conhece React nem o navegador.
    files: ['packages/cor/src/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: ['react*', 'zustand*', '../../../src/*'] }],
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'navigator'],
    },
  },
  { files: ['**/*.{js,mjs}'], languageOptions: { globals: globals.node } },
  // Estes scripts abrem o app e rodam trechos dentro da página.
  { files: ['scripts/{medir,gif}.mjs'], languageOptions: { globals: globals.browser } },
  prettier,
);
