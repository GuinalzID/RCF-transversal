/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 / FT-008 · licença pendente */
import type { Modelos } from "../../sdk/tipos";
import { validar } from "../../sdk/validacao";
import { compativel, faixaPara } from "../../dominio/apoio";
import { custo, aniversario } from "../../dominio/vigencia";
import { digest, exige, iso } from "../ambiente";
import type { Privado } from "../http/consultas";
import { origemMP } from "./perfil";

/** APO1. Uma política ausente ou inválida não suspende o restante do produto. */
async function canal({ p, e, produto, s, agora }: Privado) {
  const a = p.apoio,
    q = a?.politica,
    ok = a?.autorizacoes;
  if (
    !a ||
    produto === "livrame" ||
    a.produto !== produto ||
    a.publicado !== true ||
    a.ambiente !== "teste" ||
    e.AMBIENTE !== "teste" ||
    p.ambiente !== "teste" ||
    p.canal !== "web" ||
    a.canal !== p.canal ||
    p.pais !== "BR" ||
    p.moeda !== "BRL" ||
    p.provedor !== "mercadopago" ||
    p.checkout !== origemMP ||
    !/^[1-9]\d{0,17}$/.test(p.conta) ||
    !e.PAGAMENTOS ||
    ok?.juridica !== true ||
    ok.fiscal !== true ||
    ok.loja !== true ||
    ok.provedor !== true ||
    !validar("PoliticaApoio", q) ||
    typeof p.responsavel !== "string" ||
    !p.responsavel.trim() ||
    p.responsavel.length > 160 ||
    q.faixas.some(
      (f, i) =>
        !p.recursos.includes(f.recurso) ||
        (i > 0 && f.piso <= q.faixas[i - 1].piso),
    ) ||
    new Set(q.meios.map((m) => m.meio)).size !== q.meios.length
  )
    return;
  // Só anunciar intervalos cujas extremidades estão cobertas pela tarifa vigente.
  const meios = q.meios.filter(
    (m) =>
      m.minimo <= m.maximo &&
      [m.minimo, m.maximo].every(
        (n) => custo(n, "BRL", p.tarifas[m.meio], agora)?.permitido,
      ),
  );
  if (!meios.length) return;
  const politica = { ...q, meios };
  const aceite = await digest(
    JSON.stringify([
      produto,
      s.titular,
      p.ambiente,
      p.canal,
      p.provedor,
      p.conta,
      p.responsavel,
      p.fuso,
      politica,
    ]),
  );
  return { politica, responsavel: p.responsavel, aceite };
}

/** Conferir inclusive antes de reexibir uma preferência ainda não paga. */
export async function validarApoio(ctx: Privado, entrada: Modelos["Apoiar"]) {
  const { p } = ctx;
  const atual = await canal(ctx);
  exige(
    atual &&
      atual.aceite === entrada.aceite &&
      compativel(atual.politica, entrada),
    409,
    "revisar-apoio",
  );
  exige(
    custo(
      entrada.valorMenor,
      entrada.moeda,
      p.tarifas[entrada.meio],
      Date.now(),
    )?.permitido,
    409,
    "meio-indisponivel",
  );
  const { aceite: _, ...termos } = atual;
  return termos;
}

/** Cria uma reserva sem plano em lote com o aceite e a fila. O catálogo nunca é escrito. */
export async function reservarApoio(
  ctx: Privado,
  id: string,
  entrada: Modelos["Apoiar"],
) {
  const { p, e, s, produto, agora, revisao } = ctx,
    db = e.DB;
  const termos = await validarApoio(ctx, entrada);
  const [reserva] = await db.batch([
    db
      .prepare(
        `INSERT OR IGNORE INTO contratos
 SELECT produto,?,?,NULL,NULL,?,?,?,'pendente',NULL,NULL,'nenhuma' FROM produtos
 WHERE produto=? AND ativo=1 AND revisao=? AND json_extract(configuracao,'$.apoio')=json(?) AND json_extract(configuracao,'$.conta')=?`,
      )
      .bind(
        s.titular,
        id,
        entrada.versaoPolitica,
        entrada.meio,
        iso(agora),
        produto,
        revisao,
        JSON.stringify(p.apoio),
        p.conta,
      ),
    db
      .prepare(
        "INSERT INTO avulsos(produto,contrato,ambiente,provedor,conta,fuso,proxima) SELECT produto,id,?,?,?,?,? FROM contratos WHERE produto=? AND id=?",
      )
      .bind(
        e.AMBIENTE,
        p.provedor,
        p.conta,
        p.fuso,
        iso(agora + 300000),
        produto,
        id,
      ),
    db
      .prepare(
        "INSERT INTO apoios SELECT produto,contrato,? FROM avulsos WHERE produto=? AND contrato=?",
      )
      .bind(JSON.stringify({ ...termos, entrada }), produto, id),
  ]);
  exige(reserva.meta.changes, 409, "apoio-pendente-ou-alterado");
  return {
    valorMenor: entrada.valorMenor,
    moeda: entrada.moeda,
    periodo: "avulso",
    renovacao: "nenhuma",
  };
}

/** Recalcula o efeito exclusivo do aceite imutável, mesmo após retirada da campanha. */
export function lerAceite(json: string, meio: string, versao: number) {
  const { entrada, politica } = JSON.parse(json);
  exige(
    validar("Apoiar", entrada) &&
      validar("PoliticaApoio", politica) &&
      compativel(politica, entrada) &&
      entrada.meio === meio &&
      entrada.versaoPolitica === versao,
    409,
    "aceite-divergente",
  );
  const faixa =
    entrada.escolha === "receber"
      ? faixaPara(politica, entrada.valorMenor)
      : undefined;
  return { entrada, faixa };
}
/** Sem benefício o instante financeiro não abre intervalo de acesso. */
export function fimApoio(
  inicio: string,
  fuso: string,
  faixa?: Modelos["FaixaApoio"],
) {
  return faixa
    ? aniversario(inicio, faixa.periodo === "mensal" ? 1 : 12, fuso)
    : inicio;
}

/** GET exclusivo do titular. Separa pagamento comprovado, efeito e eventual revisão. */
export async function consultarApoios(ctx: Privado) {
  const { e, s, produto } = ctx;
  exige(s.perfil === "portal" && e.AMBIENTE === "teste", 403, "portal");
  const linhas = await e.DB.prepare(
    `SELECT c.id,c.criado,c.estado,c.meio,c.versao,c.fim,a.aprovado,a.falhas,b.aceite,
 v.estado AS aplicacao,r.estado AS reversao FROM contratos c
 JOIN apoios b ON b.produto=c.produto AND b.contrato=c.id
 JOIN avulsos a USING(produto,contrato)
 LEFT JOIN eventos v ON v.ambiente=a.ambiente AND v.provedor=a.provedor AND v.conta=a.conta AND v.evento=a.cobranca||'-confirmado'
 LEFT JOIN eventos r ON r.ambiente=a.ambiente AND r.provedor=a.provedor AND r.conta=a.conta AND r.evento=a.cobranca||'-estornado'
 WHERE c.produto=? AND c.titular=? AND c.plano IS NULL AND a.ambiente='teste'
 ORDER BY c.criado DESC,c.id LIMIT 20`,
  )
    .bind(produto, s.titular)
    .all<{
      id: string;
      criado: string;
      estado: string;
      meio: string;
      versao: number;
      fim: string | null;
      aprovado: string | null;
      falhas: number;
      aceite: string;
      aplicacao: string | null;
      reversao: string | null;
    }>();
  const itens = linhas.results.map((r): Modelos["ReciboApoio"] => {
    const { entrada, faixa } = lerAceite(r.aceite, r.meio, r.versao);
    const { valorMenor, escolha, moeda, meio, versaoPolitica } = entrada;
    const etapa = r.reversao ?? r.aplicacao;
    return {
      referencia: r.id,
      criado: r.criado,
      valorMenor,
      escolha,
      moeda,
      meio,
      versaoPolitica,
      faixa,
      pagamento: r.reversao
        ? "estornado"
        : r.aplicacao
          ? "confirmado"
          : "pendente",
      efeito:
        r.falhas >= 6 || etapa === "revisao"
          ? "revisao"
          : etapa !== "aplicado"
            ? "pendente"
            : r.reversao
              ? "revertido"
              : faixa
                ? "concedido"
                : "dispensado",
      inicio: r.aprovado ?? undefined,
      fim: (faixa && r.fim) || undefined,
    };
  });
  return { canal: await canal(ctx), itens };
}
