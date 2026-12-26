import { avisar, avisarErro } from '../../estado/avisos';
import { usePaleta } from '../../estado/paleta';
import { salvar } from './armazenamento';

/** Salva a paleta em edição e avisa o resultado. */
export function salvarAtual(): boolean {
  const { atual } = usePaleta.getState();
  const r = salvar(atual);
  if (r.ok) avisar(`Paleta ${atual.nome || 'sem nome'} salva neste navegador`);
  else avisarErro(r.erro);
  return r.ok;
}
