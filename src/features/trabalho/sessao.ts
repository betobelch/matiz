import { avisar, avisarErro } from '../../estado/avisos';
import { abrirPaleta, iniciarPaleta, usePaleta } from '../../estado/paleta';
import { guardarRascunho, lerRascunho } from './armazenamento';
import { decodificar, temPaleta } from './link';

/** Abre a paleta do link, se houver, e tira ela da barra de endereço. */
async function abrirLink() {
  if (!temPaleta(location.hash)) return;
  const paleta = await decodificar(location.hash);
  history.replaceState(null, '', location.pathname + location.search);
  if (!paleta) {
    avisarErro('O link está incompleto ou foi alterado. Peça para copiarem de novo.');
    return;
  }
  abrirPaleta(paleta);
  avisar(`${paleta.nome || 'Paleta'} aberta pelo link`);
}

/** Recupera o trabalho anterior, abre o link compartilhado e passa a guardar cada mudança. */
export async function iniciarSessao() {
  const rascunho = lerRascunho();
  if (rascunho) iniciarPaleta(rascunho);
  await abrirLink();
  window.addEventListener('hashchange', () => void abrirLink());

  let espera: ReturnType<typeof setTimeout> | undefined;
  let avisou = false;
  const guardar = () => {
    clearTimeout(espera);
    espera = undefined;
    const r = guardarRascunho(usePaleta.getState().atual);
    if (!r.ok && !avisou) {
      avisou = true;
      avisarErro(r.erro);
    }
  };
  usePaleta.subscribe((novo, antes) => {
    if (novo.atual === antes.atual) return;
    clearTimeout(espera);
    espera = setTimeout(guardar, 400);
  });
  window.addEventListener('pagehide', () => espera && guardar());
}
