/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
export interface Evidencia {
  objeto: string;
  autor: string;
  publicadoEm: string;
  desafio: string;
  publico: boolean;
  midia: boolean;
  codigoIsolado: boolean;
  destino: string;
}
/** A autoridade do canal devolve fatos verificados, nunca o conteúdo da publicação. */
export function comprovar(
  e: Evidencia,
  d: {
    id: string;
    inicio: string;
    fim: string;
    destino: string;
    autor: string;
  },
  agora: number,
) {
  const quando = Date.parse(e.publicadoEm);
  return (
    typeof e.objeto === "string" &&
    !!e.objeto.trim() &&
    e.objeto.length <= 512 &&
    !!d.autor &&
    e.autor === d.autor &&
    e.desafio === d.id &&
    typeof e.publicadoEm === "string" &&
    Number.isFinite(quando) &&
    e.publico === true &&
    e.midia === true &&
    e.codigoIsolado === true &&
    e.destino === d.destino &&
    Date.parse(d.inicio) <= quando &&
    quando <= agora &&
    agora < Date.parse(d.fim)
  );
}
