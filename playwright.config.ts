import { defineConfig, devices } from '@playwright/test';

const PORTA = 4174;
const ci = !!process.env.CI;
// Fora da CI usa o Chrome instalado, sem baixar outro navegador.
const channel = ci ? undefined : 'chrome';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: ci,
  workers: ci ? 2 : 4,
  retries: 0,
  reporter: ci ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://127.0.0.1:${PORTA}/`, locale: 'pt-BR', screenshot: 'only-on-failure' },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, channel },
      testIgnore: /celular/,
    },
    { name: 'celular', use: { ...devices['Pixel 7'], channel }, testMatch: /celular/ },
  ],
  // Testa o build de produção, com a CSP da hospedagem.
  webServer: {
    command: `npx vite preview --port ${PORTA} --strictPort --host 127.0.0.1`,
    url: `http://127.0.0.1:${PORTA}/`,
    reuseExistingServer: false,
  },
});
