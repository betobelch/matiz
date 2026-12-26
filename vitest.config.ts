import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    maxWorkers: 4,
    // As varreduras de cores e a compilação dos exports são pesadas em máquina ocupada.
    testTimeout: 20_000,
    coverage: {
      provider: 'v8',
      include: ['packages/cor/src/**', 'src/**/*.{ts,tsx}'],
      exclude: ['**/*.stories.tsx', 'src/main.tsx', '**/index.ts'],
      reporter: ['text-summary', 'json-summary'],
    },
    projects: [
      {
        extends: true,
        test: { name: 'cor', include: ['packages/cor/tests/**/*.test.ts'], environment: 'node' },
      },
      {
        extends: true,
        plugins: [react()],
        test: {
          name: 'interface',
          include: ['src/**/*.test.{ts,tsx}'],
          environment: 'jsdom',
          setupFiles: ['src/testes/preparo.ts'],
        },
      },
    ],
  },
});
