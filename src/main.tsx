import { Profiler, StrictMode, type ProfilerOnRenderCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { carregarPreferencias } from './estado/interface';
import './estilo.css';
import { iniciarSessao } from './features/trabalho/sessao';

const medidas: { fase: string; ms: number }[] = [];
const medir: ProfilerOnRenderCallback = (_id, fase, ms) => medidas.push({ fase, ms });

carregarPreferencias();
await iniciarSessao();

const raiz = createRoot(document.getElementById('raiz')!);
if (import.meta.env.MODE === 'perf') {
  // Build de medição (scripts/medir.mjs): igual ao de produção, com o Profiler ligado.
  Object.assign(window, { medidas });
  raiz.render(
    <Profiler id="app" onRender={medir}>
      <App />
    </Profiler>,
  );
} else {
  raiz.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
