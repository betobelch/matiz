import { avisar, avisarErro } from '../../estado/avisos';
import { usePaleta } from '../../estado/paleta';
import { copiar } from '../../ui/copiar';
import { codificar } from './link';

export async function linkAtual(): Promise<string> {
  const hash = await codificar(usePaleta.getState().atual);
  return `${location.origin}${location.pathname}${hash}`;
}

export async function compartilhar() {
  const link = await linkAtual();
  if (await copiar(link))
    return avisar('Link copiado. Ele abre esta paleta em qualquer navegador.');
  // Sem acesso à área de transferência, o link vai para a barra de endereço.
  history.replaceState(null, '', link);
  avisarErro('O navegador bloqueou a cópia. O link está na barra de endereço.');
}
