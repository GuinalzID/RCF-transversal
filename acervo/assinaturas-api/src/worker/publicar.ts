/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md §13 · FT-011 · licença pendente */
import { FlattenedSign } from "jose";
import { Temporal } from "@js-temporal/polyfill";
import {
  basePublica,
  medidas,
  leitorPublico,
  type Chave,
  type Referencia,
} from "../sdk/publico";
import { ofertaAtiva } from "./http/consultas";
import { exige, iso, politica, type Ambiente } from "./ambiente";
import { lerJson } from "../sdk/validacao";
import type { Oferta } from "../sdk/tipos";
/** A oferta de catálogo representa apenas condições gerais. Não projetar colunas adicionais do D1. */
function geral(o: Oferta): Oferta {
  const {
    plano,
    oferta,
    versaoOferta,
    moeda,
    valorMenor,
    casas,
    periodo,
    renovacao,
    recursos,
    limites,
    meios,
    condicoes,
    referenciaUSD,
  } = o;
  return {
    plano,
    oferta,
    versaoOferta,
    moeda,
    valorMenor,
    casas,
    periodo,
    renovacao,
    recursos,
    limites: limites.map(({ recurso, quantidade, janela }) => ({
      recurso,
      quantidade,
      janela,
    })),
    meios,
    condicoes,
    referenciaUSD,
    elegivel: valorMenor === 0 || meios.length > 0,
  };
}
export async function publicar(
  e: Pick<Ambiente, "DB" | "AMBIENTE">,
  r: Referencia,
  op: {
    raiz: CryptoKey;
    chaves: Chave[];
    revisao: number;
    agora: number;
    expira: number;
  },
) {
  const { produto } = r,
    { agora, revisao } = op,
    base = basePublica(r);
  exige(e.AMBIENTE === "teste");
  const [origem, linhas] = await e.DB.batch<Record<string, unknown>>([
    e.DB.prepare(
      "SELECT configuracao,revisao FROM produtos WHERE produto=? AND ativo=1",
    ).bind(produto),
    e.DB.prepare(
      "SELECT inicio,retirada,dados FROM ofertas WHERE produto=? AND inicio IS NOT NULL AND (retirada IS NULL OR retirada>?) ORDER BY plano,oferta,versao LIMIT 1001",
    ).bind(produto, iso(agora)),
  ]);
  exige(origem.results.length === 1 && linhas.results.length <= 1000);
  const fonte = origem.results[0],
    p = politica(JSON.parse(String(fonte.configuracao)), "teste");
  const ofertas: Oferta[] = [],
    prazos = [op.expira];
  for (const l of linhas.results) {
    const inicio = Date.parse(String(l.inicio));
    exige(Number.isFinite(inicio));
    if (inicio > agora) {
      prazos.push(inicio);
      continue;
    }
    if (l.retirada) prazos.push(Date.parse(String(l.retirada)));
    const o = ofertaAtiva(lerJson(String(l.dados)) as Oferta, p, agora);
    if (!o.elegivel) continue;
    if (o.referenciaUSD)
      prazos.push(
        Temporal.PlainDate.from(o.referenciaUSD.dia)
          .add({ days: 1 })
          .toZonedDateTime("America/Sao_Paulo").epochMilliseconds,
      );
    ofertas.push(geral(o));
  }
  for (const t of Object.values(p.tarifas))
    if (t)
      for (const x of [t.inicio, t.fim])
        if (Date.parse(x) > agora) prazos.push(Date.parse(x));
  const geradoEm = iso(agora),
    validoAte = iso(Math.min(...prazos));
  const catalogo = {
    tipo: "catalogo",
    formato: "1.1",
    produto,
    ambiente: r.ambiente,
    revisao: fonte.revisao,
    geradoEm,
    requer: [],
    dados: { ofertas },
  };
  const arquivos = [],
    textos = new Map<string, string>();
  for (const nome of ["catalogo", "chaves"]) {
    const cat = nome === "catalogo",
      caminho = "revisoes/" + revisao + "/" + nome + ".json",
      texto = JSON.stringify(cat ? catalogo : { keys: op.chaves });
    textos.set(caminho, texto);
    arquivos.push({
      caminho,
      midia: "application/json",
      ...(await medidas(texto)),
      revisao: cat ? fonte.revisao : revisao,
      destino: base,
      versao: cat ? "1.1" : "JWKS",
    });
  }
  const bytes = new TextEncoder().encode(
    JSON.stringify({
      base,
      produto,
      ambiente: r.ambiente,
      versao: "1.1",
      revisao,
      geradoEm,
      validoAte,
      arquivos,
    }),
  );
  const assinado = await new FlattenedSign(bytes)
    .setProtectedHeader({ alg: "ES256", kid: r.raiz.kid, typ: "manifesto+jws" })
    .sign(op.raiz);
  textos.set("manifesto.json", JSON.stringify(assinado));
  const conjunto = await leitorPublico(
    r,
    async (u) =>
      new Response(textos.get(String(u).slice(base.length)), {
        headers: { "Content-Type": "application/json" },
      }),
    () => agora,
  )();
  return { textos, conjunto };
}
