import { encerrarGrupo } from '../estado/paleta';

/** Liga e desliga o modo de arraste: sem transições, e um único passo no histórico. */
export function comecarArraste() {
  document.documentElement.dataset.arrastando = '';
  const fim = () => {
    delete document.documentElement.dataset.arrastando;
    window.removeEventListener('pointerup', fim);
    window.removeEventListener('pointercancel', fim);
    encerrarGrupo();
  };
  window.addEventListener('pointerup', fim);
  window.addEventListener('pointercancel', fim);
}

let espera: ReturnType<typeof setTimeout> | undefined;
/** No teclado, uma sequência de setas vira um passo só. */
export function pausarTeclado() {
  clearTimeout(espera);
  espera = setTimeout(encerrarGrupo, 600);
}
