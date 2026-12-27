/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import type { Oferta } from "../../sdk/tipos";
import { chaves, type Evento } from "../../aplicacao/eventos/efeitos";
import {
  type Ambiente,
  type Politica,
  digest,
  exige,
  iso,
  chamar,
  politica,
} from "../ambiente";
import { validar } from "../../sdk/validacao";
import { notificar, conciliarAvulsos } from "./avulsos";
import { aniversario } from "../../dominio/vigencia";
import { lerAceite, fimApoio } from "./apoios";

/** Somente o adaptador privado autentica e normaliza a mensagem original. */
export async function receber(
  e: Ambiente,
  produto: string,
  p: Politica,
  req: Request,
) {
  exige(e.PAGAMENTOS, 503, "provedor-inativo");
  // A entrega assinada tem canal próprio. Preservar o corpo original e
  // excluir credenciais de sessão e metadados alheios ao perfil contratado.
  exige(
    !req.headers.has("Authorization") &&
      !req.headers.has("Cookie") &&
      (p.provedor === "mercadopago" || !new URL(req.url).search),
    403,
    "origem",
  );
  if (p.provedor === "mercadopago") {
    const evento = await notificar(e, p, produto, req);
    if (evento) await registrarEProcessar(e, p, produto, evento);
    return;
  }
  const headers = new Headers();
  for (const nome of [
    "Content-Type",
    "Webhook-Id",
    "Webhook-Timestamp",
    "Webhook-Signature",
  ]) {
    const valor = req.headers.get(nome);
    exige(valor, 403, "assinatura");
    headers.set(nome, valor);
  }
  const resposta = await e.PAGAMENTOS.fetch(
    new Request("https://interno/webhook/" + produto, {
      method: "POST",
      headers,
      body: req.body,
      redirect: "error",
      signal: AbortSignal.timeout(4500),
      duplex: "half",
    } as RequestInit),
  );
  exige(resposta.status === 200, 403, "origem");
  return registrar(e, p, produto, (await resposta.json()) as Evento);
}
/** Tenta o efeito já nesta rodada. O registro sobrevive a falhas no segundo lote. */
async function registrarEProcessar(
  e: Ambiente,
  p: Politica,
  produto: string,
  v: Evento,
) {
  await registrar(e, p, produto, v);
  await processar(e, v);
}

/** Confirma a entrega somente depois do registro durável, inclusive em reentrega. */
export async function registrar(
  e: Ambiente,
  p: Politica,
  produto: string,
  v: Evento,
) {
  exige(
    v.ambiente === e.AMBIENTE &&
      v.produto === produto &&
      v.provedor === p.provedor &&
      v.conta === p.conta,
    403,
    "escopo",
  );
  exige(
    ["confirmado", "liquidado", "estornado", "recusado", "cancelado"].includes(
      v.tipo,
    ) &&
      [v.evento, v.contrato, v.cobranca].every(
        (x) => typeof x === "string" && x.length && x.length <= 128,
      ) &&
      Number.isSafeInteger(v.valorMenor) &&
      v.valorMenor > 0 &&
      v.moeda === p.moeda,
  );
  exige(
    iso(Date.parse(v.inicio)) === v.inicio &&
      iso(Date.parse(v.fim)) === v.fim &&
      (v.fim > v.inicio ||
        (v.provedor === "mercadopago" && v.fim === v.inicio)),
  );
  const {
    ambiente,
    provedor,
    conta,
    evento,
    contrato,
    cobranca,
    moeda,
    valorMenor,
    inicio,
    fim,
    tipo,
  } = v;
  const dados = JSON.stringify({
    ambiente,
    produto,
    provedor,
    conta,
    evento,
    contrato,
    cobranca,
    moeda,
    valorMenor,
    inicio,
    fim,
    tipo,
  });
  const instante = iso(Date.now());
  const db = e.DB;
  const avulso = provedor === "mercadopago";
  const lote = [];
  if (avulso) {
    exige(
      ambiente === "teste" &&
        ["confirmado", "estornado"].includes(tipo) &&
        evento === cobranca + "-" + tipo,
      409,
      "evento-invalido",
    );
    // A reserva só existe com seu evento. Não trocar o vínculo em reentregas.
    lote.push(
      db
        .prepare(
          `UPDATE avulsos SET cobranca=?,aprovado=?
      WHERE ambiente=? AND provedor=? AND conta=? AND produto=? AND contrato=?
      AND cobranca IS NULL AND NOT EXISTS (
        SELECT 1 FROM eventos WHERE ambiente=? AND provedor=? AND conta=? AND evento=? AND dados<>?
      ) AND NOT EXISTS (
        SELECT 1 FROM avulsos WHERE ambiente=? AND provedor=? AND conta=? AND cobranca=?
      )`,
        )
        .bind(
          cobranca,
          inicio,
          ambiente,
          provedor,
          conta,
          produto,
          contrato,
          ambiente,
          provedor,
          conta,
          evento,
          dados,
          ambiente,
          provedor,
          conta,
          cobranca,
        ),
    );
  }
  const condicao = avulso
    ? " WHERE EXISTS (SELECT 1 FROM avulsos WHERE ambiente=? AND provedor=? AND conta=? AND produto=? AND contrato=? AND cobranca=? AND aprovado=?)"
    : " WHERE 1";
  lote.push(
    db
      .prepare(
        "INSERT INTO eventos SELECT ?,?,?,?,?,?,'pendente',?,0" +
          condicao +
          " ON CONFLICT DO NOTHING",
      )
      .bind(
        ambiente,
        provedor,
        conta,
        evento,
        dados,
        instante,
        instante,
        ...(avulso
          ? [ambiente, provedor, conta, produto, contrato, cobranca, inicio]
          : []),
      ),
  );
  if (avulso) {
    // Uma primeira confirmação tardia por webhook reativa a conferência de
    // estornos. Uma mera reentrega não resolve uma divergência financeira.
    lote.push(
      db
        .prepare(
          `UPDATE avulsos SET falhas=0,proxima=?
      WHERE changes()=1 AND produto=? AND contrato=? AND cobranca=?
      AND (falhas>=6 OR proxima='9999-12-31T00:00:00.000Z')`,
        )
        .bind(instante, produto, contrato, cobranca),
    );
  }
  lote.push(
    db
      .prepare(
        "SELECT dados FROM eventos WHERE ambiente=? AND provedor=? AND conta=? AND evento=?",
      )
      .bind(ambiente, provedor, conta, evento),
  );
  const resultado = await db.batch<{ dados: string }>(lote);
  const row = resultado.at(-1)?.results[0];
  if (avulso && row?.dados !== dados) {
    await db
      .prepare(
        "INSERT INTO auditoria(produto,ator,acao,motivo,instante) VALUES(?,'sistema','revisao-avulso',?,?)",
      )
      .bind(produto, contrato + "/cobranca-divergente", instante)
      .run();
  }
  exige(row?.dados === dados, 409, "evento-divergente");
}
/** Os gatilhos da migração atualizam a revisão apenas quando há mudança do direito. */
export async function aplicar(e: Ambiente, v: Evento) {
  const db = e.DB;
  const c = await db
    .prepare(
      "SELECT c.titular,c.estado,c.plano,c.fim,c.meio,c.versao,b.aceite,o.dados FROM contratos c LEFT JOIN ofertas o USING(produto,plano,oferta,versao) LEFT JOIN apoios b ON b.produto=c.produto AND b.contrato=c.id WHERE c.produto=? AND c.id=?",
    )
    .bind(v.produto, v.contrato)
    .first<{
      titular: string;
      estado: string;
      plano: string;
      meio: string;
      versao: number;
      aceite: string | null;
      fim: string | null;
      dados: string;
    }>();
  exige(c, 409, "pendente");
  const apoio = c.aceite ? lerAceite(c.aceite, c.meio, c.versao) : undefined;
  const oferta: Pick<
    Oferta,
    "valorMenor" | "moeda" | "recursos" | "versaoOferta"
  > & { periodo?: Oferta["periodo"] } = apoio
    ? {
        ...apoio.entrada,
        versaoOferta: c.versao,
        recursos: apoio.faixa ? [apoio.faixa.recurso] : [],
        periodo: apoio.faixa?.periodo,
      }
    : JSON.parse(c.dados);
  exige(
    (apoio
      ? c.plano === null &&
        v.provedor === "mercadopago" &&
        e.AMBIENTE === "teste"
      : validar("Oferta", oferta)) &&
      oferta.valorMenor === v.valorMenor &&
      oferta.moeda === v.moeda,
    409,
    "divergencia",
  );
  const lista = [];
  const referencias: string[] = [];
  const pagou = v.tipo === "confirmado" || v.tipo === "liquidado";
  const agora = iso(Date.now());
  if (v.provedor === "mercadopago") {
    const origem = await db
      .prepare(
        "SELECT fuso FROM avulsos WHERE produto=? AND contrato=? AND ambiente=? AND provedor=? AND conta=? AND cobranca=? AND aprovado=?",
      )
      .bind(
        v.produto,
        v.contrato,
        e.AMBIENTE,
        v.provedor,
        v.conta,
        v.cobranca,
        v.inicio,
      )
      .first<{ fuso: string }>();
    exige(
      origem &&
        v.ambiente === "teste" &&
        v.evento === v.cobranca + "-" + v.tipo &&
        (v.tipo === "confirmado" || v.tipo === "estornado") &&
        (apoio
          ? fimApoio(v.inicio, origem.fuso, apoio.faixa)
          : aniversario(
              v.inicio,
              oferta.periodo === "mensal" ? 1 : 12,
              origem.fuso,
            )) === v.fim,
      409,
      "origem-divergente",
    );
    // Repor somente recusas legadas por consulta vazia. O índice de compra
    // aberta impede a retomada se houver outra contratação incompatível.
    if (pagou && c.estado === "recusado")
      lista.push(
        db
          .prepare(
            "UPDATE contratos SET estado='pendente' WHERE produto=? AND id=? AND estado='recusado'",
          )
          .bind(v.produto, v.contrato),
      );
  }
  // A dispensa encerra a reserva com recibo, sem produzir ou revogar direitos.
  if (apoio && !apoio.faixa && pagou)
    lista.push(
      db
        .prepare(
          "UPDATE contratos SET estado='concluido',inicio=?,fim=? WHERE produto=? AND id=? AND estado='pendente'",
        )
        .bind(v.inicio, v.fim, v.produto, v.contrato),
    );
  for (const recurso of oferta.recursos) {
    const k = chaves(v, c.titular, recurso);
    const [credito, id, estorno] = await Promise.all(
      [k.credito, k.efeito, k.estorno].map(digest),
    );
    referencias.push(credito);
    lista.push(
      db
        .prepare("INSERT OR IGNORE INTO efeitos VALUES(?,?,?,?,?)")
        .bind(v.produto, id, v.contrato, v.evento, v.tipo),
    );
    if (pagou) {
      lista.push(
        db
          .prepare(
            `INSERT INTO direitos SELECT ?,?,?,?,?,?,?,?,NULL,?
 WHERE EXISTS(SELECT 1 FROM efeitos WHERE produto=? AND id=? AND evento=?)
 AND NOT EXISTS(SELECT 1 FROM efeitos WHERE produto=? AND id=?)
 AND NOT EXISTS(SELECT 1 FROM eventos WHERE ambiente=? AND provedor='mercadopago' AND conta=? AND evento=? AND ?='mercadopago')
 AND EXISTS(SELECT 1 FROM contratos WHERE produto=? AND id=? AND estado IN ('ativo','pendente'))
 ON CONFLICT DO NOTHING`,
          )
          .bind(
            v.produto,
            c.titular,
            recurso,
            credito,
            apoio ? "apoio" : "assinatura",
            apoio ? "apoio" : c.plano,
            v.inicio,
            v.fim,
            String(oferta.versaoOferta),
            v.produto,
            id,
            v.evento,
            v.produto,
            estorno,
            v.ambiente,
            v.conta,
            v.cobranca + "-estornado",
            v.provedor,
            v.produto,
            v.contrato,
          ),
      );
      lista.push(
        db
          .prepare(
            `UPDATE contratos SET estado=?,inicio=COALESCE(inicio,?),fim=MAX(COALESCE(fim,''),?) WHERE produto=? AND id=? AND estado IN ('ativo','pendente') AND EXISTS(SELECT 1 FROM direitos WHERE produto=? AND titular=? AND recurso=? AND referencia=? AND revogado IS NULL)`,
          )
          .bind(
            apoio ? "concluido" : "ativo",
            v.inicio,
            v.fim,
            v.produto,
            v.contrato,
            v.produto,
            c.titular,
            recurso,
            credito,
          ),
      );
    } else if (v.tipo === "estornado") {
      lista.push(
        db
          .prepare(
            "UPDATE direitos SET revogado=? WHERE produto=? AND titular=? AND recurso=? AND referencia=? AND revogado IS NULL",
          )
          .bind(agora, v.produto, c.titular, recurso, credito),
      );
    }
  }
  if (
    v.tipo === "cancelado" ||
    (v.provedor === "mercadopago" && v.tipo === "estornado")
  )
    lista.push(
      db
        .prepare(
          "UPDATE contratos SET estado='encerrado',renovacao='nenhuma' WHERE produto=? AND id=?",
        )
        .bind(v.produto, v.contrato),
    );
  if (v.tipo === "recusado")
    lista.push(
      db
        .prepare(
          "UPDATE contratos SET estado='recusado' WHERE produto=? AND id=? AND estado='pendente'",
        )
        .bind(v.produto, v.contrato),
    );
  // Confirmação sem direito nem reversão correspondente não é sucesso.
  // O teste ocorre dentro do mesmo lote das escritas, inclusive sob concorrência.
  const verificar = v.provedor === "mercadopago" && pagou;
  const resultado = verificar
    ? `CASE WHEN
      EXISTS (SELECT 1 FROM eventos WHERE ambiente=? AND provedor=? AND conta=? AND evento=?)
      OR (CASE WHEN ?=0 THEN EXISTS (SELECT 1 FROM contratos WHERE produto=? AND id=? AND plano IS NULL AND estado='concluido')
      ELSE (SELECT count(*) FROM direitos d WHERE d.produto=? AND d.titular=? AND d.revogado IS NULL
          AND d.referencia IN (SELECT value FROM json_each(?)))=? END)
      THEN 'aplicado' ELSE 'revisao' END`
    : "'aplicado'";
  lista.push(
    db
      .prepare(
        "UPDATE eventos SET estado=" +
          resultado +
          " WHERE ambiente=? AND provedor=? AND conta=? AND evento=? AND estado='pendente'",
      )
      .bind(
        ...(verificar
          ? [
              v.ambiente,
              v.provedor,
              v.conta,
              v.cobranca + "-estornado",
              referencias.length,
              v.produto,
              v.contrato,
              v.produto,
              c.titular,
              JSON.stringify(referencias),
              referencias.length,
            ]
          : []),
        v.ambiente,
        v.provedor,
        v.conta,
        v.evento,
      ),
  );
  if (v.provedor === "mercadopago") {
    lista.push(
      db
        .prepare(
          `INSERT INTO auditoria(produto,ator,acao,motivo,instante)
      SELECT ?,'sistema',CASE estado WHEN 'revisao' THEN 'efeito-em-revisao' ELSE 'evento-processado' END,
         ? || '/' || ? || '/' || (tentativas+1),?
      FROM eventos WHERE changes()=1 AND ambiente=? AND provedor=? AND conta=? AND evento=?`,
        )
        .bind(
          v.produto,
          v.contrato,
          v.tipo,
          agora,
          v.ambiente,
          v.provedor,
          v.conta,
          v.evento,
        ),
    );
  }
  await db.batch(lista);
}
/** A entrega trata só a chave recebida. A varredura agendada recupera até dez pendências. */
export async function processar(e: Ambiente, alvo?: Evento) {
  const agora = Date.now();
  const filtro = alvo
    ? " AND ambiente=? AND provedor=? AND conta=? AND evento=?"
    : "";
  const fila = await e.DB.prepare(
    "SELECT ambiente,provedor,conta,evento,dados,tentativas FROM eventos WHERE estado='pendente' AND proxima_tentativa<=?" +
      filtro +
      " ORDER BY proxima_tentativa,evento LIMIT 10",
  )
    .bind(
      iso(agora),
      ...(alvo ? [alvo.ambiente, alvo.provedor, alvo.conta, alvo.evento] : []),
    )
    .all<
      Pick<Evento, "ambiente" | "provedor" | "conta" | "evento"> & {
        dados: string;
        tentativas: number;
      }
    >();
  for (const r of fila.results) {
    // Uma entrada incompleta não pode interromper a fila nem alterar outra entrega.
    let integro = false;
    let origem: Evento | undefined;
    try {
      const v: Evento = JSON.parse(r.dados);
      exige(
        v.ambiente === e.AMBIENTE &&
          v.ambiente === r.ambiente &&
          v.provedor === r.provedor &&
          v.conta === r.conta &&
          v.evento === r.evento &&
          [v.contrato, v.produto, v.cobranca].every(
            (x) => typeof x === "string" && x.length > 0 && x.length <= 128,
          ) &&
          [
            "confirmado",
            "liquidado",
            "estornado",
            "recusado",
            "cancelado",
          ].includes(v.tipo) &&
          Number.isSafeInteger(v.valorMenor) &&
          v.valorMenor > 0 &&
          iso(Date.parse(v.inicio)) === v.inicio &&
          iso(Date.parse(v.fim)) === v.fim &&
          (v.fim > v.inicio ||
            (v.provedor === "mercadopago" && v.fim === v.inicio)),
        409,
      );
      integro = true;
      origem = v;
      await aplicar(e, v);
    } catch {
      const atualizar = e.DB.prepare(
        "UPDATE eventos SET estado=?,tentativas=tentativas+1,proxima_tentativa=? WHERE ambiente=? AND provedor=? AND conta=? AND evento=? AND estado='pendente' AND tentativas=?",
      ).bind(
        !integro || r.tentativas >= 5 ? "revisao" : "pendente",
        iso(agora + 60000 * 2 ** r.tentativas),
        r.ambiente,
        r.provedor,
        r.conta,
        r.evento,
        r.tentativas,
      );
      if (origem?.provedor === "mercadopago")
        await e.DB.batch([
          atualizar,
          e.DB.prepare(
            `INSERT INTO auditoria(produto,ator,acao,motivo,instante)
          SELECT produto,'sistema','falha-aplicacao',?,? FROM avulsos
          WHERE changes()=1 AND produto=? AND contrato=? AND ambiente=? AND provedor=? AND conta=?`,
          ).bind(
            origem.contrato + "/" + origem.tipo + "/" + (r.tentativas + 1),
            iso(agora),
            origem.produto,
            origem.contrato,
            r.ambiente,
            r.provedor,
            r.conta,
          ),
        ]);
      else await atualizar.run();
    }
  }
}
/** Janela sobreposta inclui a entrega inicial perdida. Cursor só avança após persistência. */
export async function reconciliar(e: Ambiente) {
  await processar(e);
  if (!e.PAGAMENTOS) return;
  const linhas = await e.DB.prepare(
    `SELECT p.produto,p.configuracao,c.cursor,c.instante,r.tentativa FROM produtos p
      LEFT JOIN conciliacao c USING(produto) LEFT JOIN rodadas r USING(produto)
      WHERE ativo=1 AND json_extract(p.configuracao,'$.provedor') IS NOT 'desativado'
      ORDER BY r.tentativa,p.produto LIMIT 3`,
  ).all<{
    produto: string;
    configuracao: string;
    tentativa: string | null;
    cursor: string | null;
    instante: string | null;
  }>();
  for (const l of linhas.results) {
    const instante = iso(Date.now());
    const reserva = await e.DB.prepare(
      `INSERT INTO rodadas VALUES(?,?) ON CONFLICT(produto)
      DO UPDATE SET tentativa=excluded.tentativa WHERE tentativa IS ? AND tentativa<excluded.tentativa`,
    )
      .bind(l.produto, instante, l.tentativa)
      .run();
    if (!reserva.meta.changes) continue;
    try {
      const p = politica(JSON.parse(l.configuracao), e.AMBIENTE);
      if (p.provedor === "mercadopago") {
        await conciliarAvulsos(e, p, l.produto, (v) =>
          registrarEProcessar(e, p, l.produto, v),
        );
        await e.DB.prepare(
          "INSERT OR REPLACE INTO conciliacao SELECT produto,NULL,tentativa FROM rodadas WHERE produto=? AND tentativa=?",
        )
          .bind(l.produto, instante)
          .run();
        continue;
      }
      const pagina = await chamar<{
        eventos: Evento[];
        proximo: string | null;
      }>(e.PAGAMENTOS, "conciliar", {
        produto: l.produto,
        ambiente: e.AMBIENTE,
        conta: p.conta,
        desde: l.instante ? iso(Date.parse(l.instante) - 300000) : null,
        cursor: l.cursor,
        limite: 10,
      });
      exige(
        Array.isArray(pagina.eventos) &&
          pagina.eventos.length <= 10 &&
          (pagina.proximo === null ||
            (typeof pagina.proximo === "string" &&
              pagina.proximo.length > 0 &&
              pagina.proximo !== l.cursor)),
      );
      for (const v of pagina.eventos) await registrar(e, p, l.produto, v);
      await e.DB.prepare(
        "INSERT OR REPLACE INTO conciliacao SELECT produto,?,? FROM rodadas WHERE produto=? AND tentativa=?",
      )
        .bind(
          pagina.proximo,
          pagina.proximo ? l.instante : instante,
          l.produto,
          instante,
        )
        .run();
    } catch {
      // Isolar o produto com falha sem persistir resposta, token ou cursor externo no diagnóstico.
      await e.DB.prepare(
        "INSERT INTO auditoria(produto,ator,acao,motivo,instante) VALUES(?,'sistema','falha-conciliacao','cursor-preservado',?)",
      )
        .bind(l.produto, instante)
        .run();
    }
  }
}
