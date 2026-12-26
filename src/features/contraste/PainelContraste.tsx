import { Daltonismo } from './Daltonismo';
import { MatrizContraste } from './MatrizContraste';
import { ParesRecomendados } from './ParesRecomendados';

export default function PainelContraste() {
  return (
    <>
      <ParesRecomendados />
      <MatrizContraste />
      <Daltonismo />
    </>
  );
}
