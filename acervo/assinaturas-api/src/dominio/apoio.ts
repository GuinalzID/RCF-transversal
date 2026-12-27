/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 / FT-008 · licença pendente */
import type { Modelos } from "../sdk/tipos";
/** APO3. Só a faixa do último piso alcançado vale para o valor total. */
export function faixaPara(p: Modelos["PoliticaApoio"], valor: number) {
  if (!Number.isSafeInteger(valor) || valor < 1) return;
  return p.faixas.findLast((f) => f.piso <= valor);
}
/** A escolha acompanha a versão exibida. Nunca ajustar o período implicitamente. */
export function compativel(p: Modelos["PoliticaApoio"], a: Modelos["Apoiar"]) {
  const m = p.meios.find((x) => x.meio === a.meio);
  if (
    !m ||
    a.confirmar !== true ||
    p.versaoPolitica !== a.versaoPolitica ||
    p.moeda !== a.moeda ||
    !Number.isSafeInteger(a.valorMenor) ||
    a.valorMenor < m.minimo ||
    a.valorMenor > m.maximo
  )
    return false;
  return a.escolha === "dispensar"
    ? a.piso === undefined
    : a.escolha === "receber" &&
        a.piso !== undefined &&
        faixaPara(p, a.valorMenor)?.piso === a.piso;
}
/** Converte texto decimal sem arredondar centavos nem admitir notação científica. */
export function centavos(texto: string) {
  if (!/^\d{1,9}([,.]\d{1,2})?$/.test(texto)) return 0;
  const [inteiro, fracao = ""] = texto.split(/[,.]/);
  return Number(inteiro + fracao.padEnd(2, "0"));
}
