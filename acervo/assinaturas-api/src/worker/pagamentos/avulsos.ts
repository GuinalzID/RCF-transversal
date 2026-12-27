/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { lerAceite, fimApoio } from "./apoios";
import { aniversario } from "../../dominio/vigencia";
import { lerCorpo, uuid, validar } from "../../sdk/validacao";
import { type Ambiente, type Politica, exige, iso, Falha } from "../ambiente";
import type { Evento } from "../../aplicacao/eventos/efeitos";

/** Somente a resposta do binding autenticado contém dados usados no efeito. */
type Leitura =
  | { situacao: "sem-pagamento" }
  | { situacao: "aguardar" | "recusado"; contrato: string; cobranca: string }
  | {
      situacao: "confirmado" | "estornado";
      contrato: string;
      cobranca: string;
      conta: string;
      valorMenor: number;
      meio: string;
      inicio: string;
    };

/** Uma consulta não pode avançar o cursor em erro remoto ou converter falha em crédito. */
async function ler(
  e: Ambiente,
  p: Politica,
  produto: string,
  rota: string,
  dados:
    | { contratacao: string; vinculada?: string }
    | { pagamento: string; assinatura: string; requisicao: string },
) {
  exige(e.AMBIENTE === "teste" && e.PAGAMENTOS && p.moeda === "BRL", 503);
  const r = await e.PAGAMENTOS.fetch(
    new Request("https://interno/" + rota, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(4500),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ambiente: e.AMBIENTE,
        conta: p.conta,
        produto,
        ...dados,
      }),
    }),
  );
  exige(
    r.status === 200,
    r.status === 403 ? 403 : 503,
    r.status === 409 ? "pagamento-ambiguo" : "pagamento-nao-verificado",
  );
  const v = (await lerCorpo(r, 4096)) as Leitura;
  exige(v && typeof v === "object", 503, "resposta-invalida");
  if (v.situacao === "sem-pagamento") {
    exige(
      "contratacao" in dados && Object.keys(v).length === 1,
      409,
      "consulta-divergente",
    );
    return v;
  }
  // A resposta não escolhe outra intenção na fila nem outra cobrança no webhook.
  exige(
    typeof v.contrato === "string" &&
      uuid.test(v.contrato) &&
      typeof v.cobranca === "string" &&
      /^[1-9]\d{0,17}$/.test(v.cobranca) &&
      ("contratacao" in dados
        ? dados.contratacao === v.contrato &&
          (!dados.vinculada || dados.vinculada === v.cobranca)
        : dados.pagamento === v.cobranca),
    409,
    "consulta-divergente",
  );
  return v;
}

/** MP3. Conferir a intenção sem reservar a cobrança antes do registro durável. */
async function normalizar(
  e: Ambiente,
  p: Politica,
  produto: string,
  v: Leitura,
): Promise<Evento | undefined> {
  if (v.situacao === "sem-pagamento") return;
  const c = await e.DB.prepare(
    `SELECT c.meio,c.criado,b.aceite,o.dados,a.fuso,c.plano,c.oferta,c.versao FROM avulsos a
    JOIN contratos c ON a.produto=c.produto AND a.contrato=c.id
    LEFT JOIN apoios b ON b.produto=c.produto AND b.contrato=c.id
    LEFT JOIN ofertas o ON o.produto=c.produto AND o.plano=c.plano AND o.oferta=c.oferta AND o.versao=c.versao
    WHERE a.produto=? AND a.contrato=? AND a.ambiente=? AND a.provedor=? AND a.conta=?`,
  )
    .bind(produto, v.contrato, e.AMBIENTE, p.provedor, p.conta)
    .first<{
      meio: string;
      criado: string;
      dados: string;
      aceite: string | null;
      fuso: string;
      plano: string;
      oferta: string;
      versao: number;
    }>();
  if (!("inicio" in v)) {
    // Guardar sem crédito até para recusa. O comprador ainda pode tentar outro cartão.
    exige(c && ["aguardar", "recusado"].includes(v.situacao), 409, "escopo");
    await e.DB.prepare(
      "INSERT INTO avisos_avulsos VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING",
    )
      .bind(produto, v.contrato, v.cobranca, v.situacao, iso(Date.now()))
      .run();
    return;
  }
  exige(
    c &&
      c.meio === v.meio &&
      v.conta === p.conta &&
      typeof v.inicio === "string" &&
      Number.isFinite(Date.parse(v.inicio)) &&
      iso(Date.parse(v.inicio)) === v.inicio &&
      v.inicio >= c.criado &&
      Date.parse(v.inicio) <= Date.now() + 300000 &&
      /^\d+$/.test(v.cobranca) &&
      ["confirmado", "estornado"].includes(v.situacao),
    409,
    "escopo",
  );
  let fim: string;
  if (c.aceite) {
    const { entrada, faixa } = lerAceite(c.aceite, c.meio, c.versao);
    exige(
      c.plano === null && entrada.valorMenor === v.valorMenor,
      409,
      "apoio-divergente",
    );
    fim = fimApoio(v.inicio, c.fuso, faixa);
  } else {
    const o = JSON.parse(c.dados);
    exige(
      validar("Oferta", o) &&
        o.plano === c.plano &&
        o.oferta === c.oferta &&
        o.versaoOferta === c.versao &&
        o.meios.some((meio) => meio === c.meio) &&
        o.casas === 2 &&
        o.valorMenor === v.valorMenor &&
        o.moeda === "BRL" &&
        o.renovacao === "manual" &&
        ["mensal", "anual"].includes(o.periodo),
      409,
      "oferta",
    );
    fim = aniversario(v.inicio, o.periodo === "mensal" ? 1 : 12, c.fuso);
  }
  return {
    ambiente: e.AMBIENTE,
    produto,
    provedor: p.provedor,
    conta: p.conta,
    evento: v.cobranca + "-" + v.situacao,
    contrato: v.contrato,
    cobranca: v.cobranca,
    moeda: "BRL",
    valorMenor: v.valorMenor,
    inicio: v.inicio,
    fim,
    tipo: v.situacao,
  };
}

/** Só os campos definidos no perfil assinado atravessam o canal privado. */
export async function notificar(
  e: Ambiente,
  p: Politica,
  produto: string,
  req: Request,
) {
  const q = new URL(req.url).searchParams,
    pagamento = q.get("data.id");
  exige(
    q.size === 2 &&
      q.get("type") === "payment" &&
      pagamento &&
      /^[1-9]\d{0,17}$/.test(pagamento),
    403,
    "origem",
  );
  const assinatura = req.headers.get("x-signature"),
    requisicao = req.headers.get("x-request-id");
  exige(
    assinatura &&
      assinatura.length <= 128 &&
      requisicao &&
      requisicao.length <= 128,
    403,
    "assinatura",
  );
  const corpo = (await lerCorpo(req, 16384).catch(() => {
    throw new Falha(400, "entrada-invalida");
  })) as { type: string; live_mode: boolean; data?: { id: unknown } };
  exige(
    corpo?.type === "payment" &&
      corpo.live_mode === false &&
      (typeof corpo.data?.id === "string" ||
        Number.isSafeInteger(corpo.data?.id)) &&
      String(corpo.data?.id) === pagamento,
    403,
    "escopo",
  );
  try {
    const leitura = await ler(e, p, produto, "notificacao", {
      pagamento,
      assinatura,
      requisicao,
    });
    return await normalizar(e, p, produto, leitura);
  } catch (erro) {
    // Não persistir material de autenticação nem registrar tráfego sem origem comprovada.
    if (
      erro instanceof Falha &&
      (erro.status === 409 || erro.message === "pagamento-ambiguo")
    ) {
      await e.DB.prepare(
        "INSERT INTO auditoria(produto,ator,acao,motivo,instante) VALUES(?,'sistema','notificacao-divergente',?,?)",
      )
        .bind(produto, pagamento + "/" + erro.message, iso(Date.now()))
        .run();
    }
    throw erro;
  }
}

/** MP3/E3. Fila indexada por produto com limite de trabalho, recuo e revisão após seis falhas. */
export async function conciliarAvulsos(
  e: Ambiente,
  p: Politica,
  produto: string,
  guardar: (evento: Evento) => Promise<void>,
) {
  const agora = Date.now();
  const fila = await e.DB.prepare(
    `SELECT a.contrato,a.cobranca,a.falhas,a.proxima,c.criado,c.fim FROM avulsos a
    JOIN contratos c ON c.produto=a.produto AND c.id=a.contrato
    WHERE a.produto=? AND a.ambiente=? AND a.provedor=? AND a.conta=? AND a.proxima<=? AND a.falhas<6
    ORDER BY a.proxima,a.contrato LIMIT 3`,
  )
    .bind(produto, e.AMBIENTE, p.provedor, p.conta, iso(agora))
    .all<{
      contrato: string;
      cobranca: string | null;
      falhas: number;
      proxima: string;
      criado: string;
      fim: string | null;
    }>();
  for (const c of fila.results) {
    let motivo = "",
      falhas = 0,
      proxima = agora + (c.fim ? 86400000 : 900000);
    try {
      const leitura = await ler(e, p, produto, "consultar", {
        contratacao: c.contrato,
        vinculada: c.cobranca ?? undefined,
      });
      const evento = await normalizar(e, p, produto, leitura);
      if (evento) await guardar(evento);
      // Uma busca vazia não prova recusa. Nem uma tentativa recusada exclui outra.
      if (!evento && (c.fim || agora - Date.parse(c.criado) >= 3600000)) {
        motivo = leitura.situacao;
        falhas = c.falhas + 1;
        proxima = agora + 900000 * 2 ** c.falhas;
      }
      if (
        leitura.situacao === "estornado" ||
        (evento && c.fim && c.fim <= iso(agora))
      )
        proxima = Date.parse("9999-12-31T00:00:00Z");
    } catch (err) {
      motivo = err instanceof Falha ? err.message : "consulta-indisponivel";
      falhas = c.falhas + 1;
      proxima = agora + 900000 * 2 ** c.falhas;
    }
    // Uma rodada concorrente não sobrescreve o avanço nem duplica o diagnóstico.
    const avancar = e.DB.prepare(
      "UPDATE avulsos SET proxima=?,falhas=? WHERE produto=? AND contrato=? AND proxima=? AND falhas=?",
    ).bind(iso(proxima), falhas, produto, c.contrato, c.proxima, c.falhas);
    if (!falhas && !c.falhas) await avancar.run();
    else
      await e.DB.batch([
        avancar,
        e.DB.prepare(
          "INSERT INTO auditoria(produto,ator,acao,motivo,instante) SELECT ?,'sistema',?,?,? WHERE changes()=1",
        ).bind(
          produto,
          falhas >= 6 ? "revisao-avulso" : "conciliacao-avulso",
          c.contrato + "/" + falhas + "/" + (motivo || "recuperado"),
          iso(agora),
        ),
      ]);
  }
}
