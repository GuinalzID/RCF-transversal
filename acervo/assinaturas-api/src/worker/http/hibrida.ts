/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md §13 · FT-011 · licença pendente */
import { CompactSign } from "jose";
import {
  lerDireitos,
  projetarDireitos,
  sqlContratos,
  contratoPublico,
  type Privado,
} from "./consultas";
import { digest, exige, iso } from "../ambiente";
import { reservarDocumento } from "../identidade/documento";
import { conferirDireitos, validar } from "../../sdk/validacao";
import { verificarComprovante } from "../../sdk/hibrida";
/** Uma autenticação, um lote de leitura para todas as revisões, direitos e contratos. */
export async function consultarHibrida(c: Privado, resumo: boolean) {
  const { s, e, p, produto, requisicao, revisao, agora } = c,
    db = e.DB,
    h = p.consultaHibrida,
    perfil = e.HIBRIDA?.[produto];
  exige(e.AMBIENTE === "teste" && h, 404, "rota");
  exige(
    s.perfil === (resumo ? "portal" : "aplicativo") &&
      s.sujeito &&
      s.projeto &&
      s.referencia,
    403,
    "escopo",
  );
  await reservarDocumento(e, p, produto, s);
  const sujeito = await digest(
    JSON.stringify([e.AMBIENTE, s.emissor, s.projeto, s.sujeito]),
  );
  const [rev, origens, estado, pagina] = await db.batch<
    Record<string, unknown>
  >([
    ...lerDireitos(c),
    db
      .prepare(
        `SELECT d.identificador,COALESCE(v.valor,0) vinculo,a.valor contratos,
 EXISTS(SELECT 1 FROM previas_hibridas WHERE produto=p.produto AND revisao=p.revisao AND expira>?) drenando
 FROM produtos p JOIN vinculos u ON p.produto=u.produto
 LEFT JOIN documentos d ON d.produto=p.produto AND d.titular=u.titular
 LEFT JOIN revisoes_vinculo v ON v.produto=p.produto AND v.titular=u.titular
 LEFT JOIN revisoes_contratos a ON a.produto=p.produto AND a.titular=u.titular
 WHERE p.produto=? AND p.ativo=1 AND p.revisao=? AND u.titular=? AND u.emissor=? AND u.sujeito=? AND u.papel='titular'`,
      )
      .bind(iso(agora), produto, revisao, s.titular, s.emissor, sujeito),
    ...(resumo
      ? [db.prepare(sqlContratos).bind(produto, s.titular, "", 21)]
      : []),
  ]);
  const l = estado.results[0];
  exige(l && (!h.exigirCpf || l.identificador), 409, "revalidar");
  const direitos = projetarDireitos(c, rev, origens);
  exige(
    validar("DireitosAtuais", direitos) &&
      conferirDireitos(direitos, Date.now()),
    503,
    "direitos-inconsistentes",
  );
  const base = {
    versao: 1 as const,
    produto,
    requisicao,
    ambiente: e.AMBIENTE,
    revisaoPolitica: revisao,
    revisaoVinculo: l.vinculo,
    direitos,
    identificacao: {
      idPessoa: await digest(
        JSON.stringify(["pessoa", e.AMBIENTE, produto, s.titular]),
      ),
      idAutenticacao: l.identificador ?? s.sujeito,
      tipoAutenticacao: l.identificador ? "cpf" : "idp",
      emissor: s.emissor,
      projeto: s.projeto,
    },
  };
  if (resumo) {
    const itens = pagina.results.slice(0, 20) as {
      criado: string;
      inicio: string;
      situacao: string;
      id: string;
    }[];
    const proximoCursor =
      pagina.results.length > 20 ? crypto.randomUUID() : undefined;
    const comum = { ...base, revisaoContratos: l.contratos ?? 0 };
    const dados = {
      ...comum,
      sobDemanda: false,
      contratos: {
        versao: 1,
        produto,
        requisicao,
        itens: itens.map(contratoPublico),
        proximoCursor,
      },
    };
    if (new TextEncoder().encode(JSON.stringify(dados)).length > 65536)
      return { ...comum, sobDemanda: true };
    if (proximoCursor) {
      const contexto = await digest(
        JSON.stringify([produto, s.titular, false, l.contratos, 20]),
      );
      await db
        .prepare("INSERT INTO cursores VALUES(?,?,?,?)")
        .bind(proximoCursor, contexto, itens.at(-1)!.id, iso(agora + 300000))
        .run();
    }
    return dados;
  }
  const decisao = {
    ...base,
    sessao: s.referencia,
    politica: { ...h, modoRevalidacao: "online" },
    validadeSegundos: p.validadeSegundos,
  };
  const ativo = direitos.recursos?.find((x) => x.estado === "ativo");
  const emissao = perfil?.emissao;
  if (
    produto === "livrame" ||
    h.modoRevalidacao !== "temporaria" ||
    !ativo ||
    l.drenando ||
    !emissao ||
    !perfil ||
    !(h.limiteRevogacaoSegundos <= perfil.limiteSegundos)
  )
    return decisao;
  const { kid, conjunto, privada } = emissao;
  const medicao = await perfil.aferir().catch(() => undefined);
  if (
    !medicao ||
    !s.verificado ||
    agora - s.verificado > h.atrasoMaximoSegundos * 1000
  )
    return decisao;
  if (!(
    Number.isSafeInteger(medicao.atrasoSegundos) &&
    medicao.atrasoSegundos >= 0 &&
    medicao.atrasoSegundos <= h.atrasoMaximoSegundos &&
    medicao.validoAte > Date.now() &&
    conjunto.expira > Date.now()
  ))
    return decisao;
  direitos.validoAte = iso(
    Math.min(
      Date.parse(direitos.validoAte),
      conjunto.expira,
      medicao.validoAte,
    ),
  );
  decisao.politica.modoRevalidacao = "temporaria";
  exige(validar("DecisaoHibrida", decisao), 503);
  const payload = {
    iss: "gestor:teste",
    aud: "produto:" + produto,
    iat: agora / 1000,
    exp: Date.parse(direitos.validoAte) / 1000,
    dados: decisao,
  };
  const prova = await new CompactSign(
    new TextEncoder().encode(JSON.stringify(payload)),
  )
    .setProtectedHeader({ alg: "ES256", typ: "direitos+jwt", kid })
    .sign(privada);
  await verificarComprovante(
    prova,
    {
      ...decisao,
      temporaria: true,
      expira: s.expira,
      revogadas: [],
      conjunto,
      revisaoDireitos: direitos.revisao,
    },
    ativo.recurso,
  );
  if (
    new TextEncoder().encode(JSON.stringify({ ...decisao, prova })).length >
    65536
  ) {
    decisao.politica.modoRevalidacao = "online";
    return decisao;
  }
  return { ...decisao, prova };
}
