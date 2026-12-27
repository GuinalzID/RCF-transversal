/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md §13 · FT-011 · licença pendente */
import { compactVerify } from "jose";
import { cabecalho, chavePublica, type Conjunto, garantir } from "./publico.js";
import { lerJson, validar, permite, conferirDireitos } from "./validacao.js";
import type { Modelos, Resultado } from "./tipos.js";
type Decisao = Modelos["DecisaoHibrida"];
/** Proveniente da sessão autenticada e das revisões conhecidas, nunca extraído do JWS. */
export type ContextoHibrido = Pick<
  Decisao,
  | "ambiente"
  | "produto"
  | "sessao"
  | "identificacao"
  | "revisaoVinculo"
  | "revisaoPolitica"
> & {
  revisaoDireitos: number;
  expira: number;
  temporaria: boolean;
  validadeSegundos: number;
  revogadas: readonly string[];
  conjunto?: Conjunto;
};
function mesmaPessoa(a: Decisao["identificacao"], b: Decisao["identificacao"]) {
  return (
    a.idPessoa === b.idPessoa &&
    a.idAutenticacao === b.idAutenticacao &&
    a.emissor === b.emissor &&
    a.projeto === b.projeto &&
    a.tipoAutenticacao === b.tipoAutenticacao
  );
}
function conferir(d: Decisao, c: ContextoHibrido, agora: number) {
  const t = d.direitos,
    p = d.politica;
  garantir(
    validar("DecisaoHibrida", d) &&
      c.ambiente === "teste" &&
      c.produto === d.produto &&
      c.sessao === d.sessao &&
      mesmaPessoa(d.identificacao, c.identificacao) &&
      c.revisaoVinculo === d.revisaoVinculo &&
      c.revisaoPolitica === d.revisaoPolitica &&
      t.revisao >= c.revisaoDireitos &&
      t.produto === d.produto &&
      t.requisicao === d.requisicao &&
      agora < c.expira &&
      conferirDireitos(t, agora),
  );
  garantir(
    (!p.exigirCpf || d.identificacao.tipoAutenticacao === "cpf") &&
      p.atrasoMaximoSegundos + d.validadeSegundos <=
        p.limiteRevogacaoSegundos &&
      Date.parse(t.validoAte) <=
        Date.parse(t.verificadoEm) + 1000 * d.validadeSegundos,
  );
}
/** Verificação independente no consumidor e no servidor que entrega o recurso. */
export async function verificarComprovante(
  prova: string,
  c: ContextoHibrido,
  recurso: string,
  relogio = Date.now,
) {
  const m = c.conjunto;
  garantir(
    prova.length <= 65536 &&
      c.temporaria &&
      c.produto !== "livrame" &&
      m &&
      m.ambiente === c.ambiente &&
      m.produto === c.produto,
  );
  const kid = cabecalho(prova.split(".")[0], "direitos+jwt"),
    k = m.chaves.find((k) => k.kid === kid);
  garantir(k && !c.revogadas.includes(kid));
  const { payload } = await compactVerify(prova, await chavePublica(k), {
    algorithms: ["ES256"],
  });
  const x = lerJson(
    new TextDecoder("utf-8", { fatal: true }).decode(payload),
  ) as { iss: string; aud: string; exp: number; iat: number; dados: Decisao };
  const d = x.dados,
    agora = relogio();
  conferir(d, c, agora);
  garantir(
    x.iss === "gestor:teste" &&
      x.aud === "produto:" + c.produto &&
      x.exp === Date.parse(d.direitos.validoAte) / 1000 &&
      x.iat === Date.parse(d.direitos.verificadoEm) / 1000 &&
      x.exp * 1000 <= m.expira &&
      agora < m.expira &&
      d.politica.modoRevalidacao === "temporaria" &&
      d.validadeSegundos <= c.validadeSegundos &&
      permite(d.direitos, recurso, agora),
  );
  return d;
}
type Consultar = () => Promise<Resultado<Modelos["Comprovante"]>>;
/** Uma instância por sessão. Descartar na saída, em revogação ou na troca de contexto. */
export function criarRevalidador(
  consultar: Consultar,
  contexto: () => ContextoHibrido,
  relogio = Date.now,
) {
  let memoria: string | undefined,
    anterior: Decisao | undefined,
    geracao = 0,
    ultimo = -Infinity;
  function invalidar() {
    memoria = undefined;
    anterior = undefined;
    geracao++;
  }
  function agora() {
    const n = relogio();
    garantir(Number.isSafeInteger(n) && n >= ultimo);
    ultimo = n;
    return n;
  }
  async function decidir(
    recurso: string,
    operacao: "leitura" | "online" = "leitura",
  ) {
    const vez = geracao;
    try {
      const inicial = contexto();
      if (memoria && operacao === "leitura") {
        try {
          const d = await verificarComprovante(
            memoria,
            contexto(),
            recurso,
            agora,
          );
          const recente = contexto();
          conferir(d, recente, agora());
          garantir(
            vez === geracao &&
              memoria &&
              recente.temporaria &&
              recente.conjunto?.revisao === inicial.conjunto?.revisao &&
              !recente.revogadas.includes(
                cabecalho(memoria.split(".")[0], "direitos+jwt"),
              ) &&
              d.direitos.revisao === anterior?.direitos.revisao,
          );
          return {
            estado: "ativo" as const,
            origem: "memoria" as const,
            validoAte: Math.min(
              contexto().expira,
              Date.parse(d.direitos.validoAte),
            ),
          };
        } catch {
          memoria = undefined;
        }
      }
      garantir(vez === geracao);
      const resposta = await consultar();
      garantir(vez === geracao && resposta.tipo === "sucesso");
      const { prova, ...d } = resposta.dados,
        c = contexto();
      garantir(
        inicial.sessao === c.sessao &&
          inicial.produto === c.produto &&
          mesmaPessoa(inicial.identificacao, c.identificacao),
      );
      conferir(d, c, agora());
      if (
        anterior &&
        anterior.produto === c.produto &&
        anterior.sessao === c.sessao
      ) {
        garantir(
          d.revisaoPolitica >= anterior.revisaoPolitica &&
            d.revisaoVinculo >= anterior.revisaoVinculo &&
            conferirDireitos(d.direitos, agora(), anterior.direitos),
        );
      }
      anterior = d;
      memoria = undefined;
      const registro = d.direitos.recursos?.find((r) => r.recurso === recurso);
      garantir(registro && registro.estado !== "nao_confirmado");
      const ativo = permite(d.direitos, recurso, agora());
      if (ativo && prova && operacao === "leitura" && c.temporaria) {
        const verificado = await verificarComprovante(prova, c, recurso, agora);
        garantir(
          vez === geracao &&
            anterior === d &&
            JSON.stringify(verificado) === JSON.stringify(d),
        );
        memoria = prova;
      }
      conferir(d, contexto(), agora());
      return {
        estado: ativo ? ("ativo" as const) : ("inativo" as const),
        origem: "online" as const,
        validoAte: Math.min(c.expira, Date.parse(d.direitos.validoAte)),
      };
    } catch {
      memoria = undefined;
      return { estado: "Direito não confirmado" as const };
    }
  }
  /** Prepara em privado. Nunca devolve o resultado se a sessão mudou durante a operação. */
  async function entregar<T>(recurso: string, preparar: () => Promise<T>) {
    const inicio = structuredClone(contexto()),
      vez = geracao;
    const ok = await decidir(recurso);
    if (ok.estado !== "ativo") return;
    const valor = await preparar();
    const fim = contexto();
    if (
      vez !== geracao ||
      inicio.sessao !== fim.sessao ||
      inicio.produto !== fim.produto ||
      !mesmaPessoa(inicio.identificacao, fim.identificacao) ||
      inicio.revisaoVinculo !== fim.revisaoVinculo
    )
      return;
    if (
      !(agora() < ok.validoAte) ||
      inicio.revisaoDireitos !== fim.revisaoDireitos ||
      inicio.revisaoPolitica !== fim.revisaoPolitica ||
      inicio.conjunto?.revisao !== fim.conjunto?.revisao ||
      JSON.stringify(fim.revogadas) !== JSON.stringify(inicio.revogadas) ||
      inicio.temporaria !== fim.temporaria
    ) {
      if ((await decidir(recurso, "online")).estado !== "ativo") return;
    }
    if (vez === geracao && agora() < contexto().expira) return valor;
  }
  return { decidir, invalidar, entregar };
}
