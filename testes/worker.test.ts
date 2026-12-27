/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { Miniflare } from "miniflare";
import { createHmac } from "node:crypto";
import mp from "../src/worker/pagamentos/mercadopago";
import { origemMP } from "../src/worker/pagamentos/perfil";
import { conciliarAvulsos } from "../src/worker/pagamentos/avulsos";
import { it, expect, beforeAll, afterAll, vi } from "vitest";
import { readFileSync } from "node:fs";
import { atender } from "../src/worker";
import type { Oferta } from "../src/sdk/tipos";
import { amostra } from "../src/worker/teste";
import { criarCliente } from "../src/sdk";
import { type Ambiente, type Politica, digest } from "../src/worker/ambiente";
import {
  registrar,
  receber,
  processar,
  reconciliar,
} from "../src/worker/pagamentos/eventos";
import type { Evento } from "../src/aplicacao/eventos/efeitos";
import { aniversario, custo } from "../src/dominio/vigencia";
import { comprovar } from "../src/dominio/beneficios/prova";

// Os ensaios de D1 não consultam Google. A validação real da biblioteca com
// chave de teste independente é exercitada em identidade.test.ts.
vi.mock("jose", async (real) => ({
  ...(await real<typeof import("jose")>()),
  createRemoteJWKSet: () => null,
  jwtVerify: async (
    _token: string,
    _chaves: unknown,
    op: { audience: string },
  ) => {
    const agora = Math.floor(Date.now() / 1000);
    return {
      protectedHeader: { kid: "local" },
      payload: {
        sub: "usuario",
        aud: op.audience,
        iat: agora,
        auth_time: agora,
        exp: agora + 600,
      },
    };
  },
}));

const inicio = "2026-01-01T00:00:00.000Z",
  fim = "2099-01-01T00:00:00.000Z";
const origem = "https://app.example";
const tarifa = {
  moeda: "BRL",
  fixo: 100,
  pontosBase: 250,
  minimo: 0,
  extras: 0,
  maximo: 400,
  fonte: "teste",
  inicio,
  fim,
  arredondamento: "proximo" as const,
};
const p: Politica = {
  ambiente: "teste",
  responsavel: "operacao",
  origens: [origem],
  fuso: "UTC",
  projeto: "aplicativo",
  portal: "portal",
  admin: "admin",
  provedor: "teste",
  conta: "t",
  checkout: "https://checkout.example",
  recursos: ["caderno"],
  moeda: "BRL",
  canal: "web",
  pais: "BR",
  tarifas: { pix: tarifa },
  homologado: true,
  validadeSegundos: 30,
  bonus: {
    rede: "teste",
    formato: "texto",
    plano: "pro",
    versao: "1",
    recurso: "caderno",
    duracaoHoras: 2,
    bloqueioHoras: 240,
    destino: origem,
  },
};
const oferta = {
  plano: "pro",
  oferta: "anual",
  versaoOferta: 1,
  moeda: "BRL",
  valorMenor: 5000,
  casas: 2,
  periodo: "anual",
  renovacao: "manual",
  recursos: ["caderno"],
  limites: [],
  meios: ["pix"],
  elegivel: true,
  condicoes: "acesso anual",
};
const compra = { plano: "pro", oferta: "anual", versaoOferta: 1, meio: "pix" };
const retorno = vi.fn(async (req: Request) =>
  Response.json(
    req.url.endsWith("cancelar")
      ? { cancelado: true }
      : {
          checkout:
            p.checkout +
            "/checkout/" +
            ((await req.json()) as { contratacao: string }).contratacao,
          expiraEm: fim,
        },
  ),
);
let mf: Miniflare, e: Ambiente;
beforeAll(async () => {
  mf = new Miniflare({
    // O ensaio não compartilha bindings com Workers de outros projetos da máquina.
    unsafeDevRegistryPath: process.cwd() + "/.wrangler/registro-" + process.pid,
    workers: [
      {
        config: {
          name: "gestor",
          compatibilityDate: "2026-01-01",
          manifest: {
            mainModule: "index.mjs",
            modulesRoot: process.cwd(),
            modules: {
              "index.mjs": {
                type: "esm",
                contents: "export default {fetch(){return new Response()}}",
              },
            },
          },
          env: { DB: { type: "d1", id: "d1-teste" } },
        },
      },
    ],
  });
  const DB = (await mf.getD1Database("DB")) as unknown as Ambiente["DB"];
  e = {
    DB,
    AMBIENTE: "teste",
    ORIGENS: origem,
    LIMITE: { limit: async () => ({ success: true }) },
    IDENTIDADE: {
      async fetch(req) {
        const v = (await req.json()) as {
          token: string;
          projeto: string;
          emissor: string;
        };
        return Response.json({
          valido: v.token === "abc",
          ambiente: "teste",
          projeto: v.projeto,
          emissor: v.emissor,
          sub: "usuario",
          expira: Date.now() + 600000,
          verificado: Date.now(),
          forte: true,
        });
      },
    },
    PAGAMENTOS: { fetch: retorno },
    PROVAS: {
      async fetch(req) {
        const v = (await req.json()) as {
          desafio: { id: string; inicio: string };
        };
        return Response.json({
          objeto: "publicacao",
          autor: "titular",
          desafio: v.desafio.id,
          publico: true,
          midia: true,
          codigoIsolado: true,
          destino: origem,
          publicadoEm: v.desafio.inicio,
        });
      },
    },
  };
  const sql = [
    "0001-gestor",
    "0002-controle",
    "0003-avulsos",
    "0004-rodadas",
    "0005-apoios",
    "0006-hibrida",
  ]
    .map((nome) => readFileSync("migracoes/d1/" + nome + ".sql", "utf8"))
    .join("\n")
    .replace(/^--.*$/gm, "")
    .trim();
  for (const stmt of sql.split(/;\s*(?=CREATE )/)) await DB.prepare(stmt).run();
  for (const stmt of readFileSync("testes/fixtures/publico.sql", "utf8")
    .replace(/^--.*$/gm, "")
    .trim()
    .split(/;\s*(?=INSERT )/))
    await DB.prepare(stmt).run();
  for (const produto of ["alfa", "beta", "gama", "delta", "cambio"]) {
    await DB.prepare("INSERT INTO produtos VALUES(?,1,?,1)")
      .bind(produto, JSON.stringify(p))
      .run();
    await DB.prepare("INSERT INTO ofertas VALUES(?,'pro','anual',1,?,?,NULL)")
      .bind(
        produto,
        JSON.stringify({
          ...oferta,
          valorMenor: produto === "beta" ? 6000 : 5000,
        }),
        inicio,
      )
      .run();
    if (produto === "beta") continue;
    for (const projeto of ["portal", "aplicativo", "admin"]) {
      const emissor = "https://securetoken.google.com/" + projeto;
      await DB.prepare("INSERT INTO vinculos VALUES(?,?,?,'titular',?)")
        .bind(
          produto,
          emissor,
          await digest(JSON.stringify(["teste", emissor, projeto, "usuario"])),
          projeto === "admin" ? "admin" : "titular",
        )
        .run();
    }
  }
}, 30000);
afterAll(async () => {
  await mf?.dispose();
});
it("isola canal de notificações e só encaminha os cabeçalhos contratados", async () => {
  const enviar = vi.fn(async (r: Request) => {
    expect([...r.headers.keys()].sort()).toEqual([
      "content-type",
      "webhook-id",
      "webhook-signature",
      "webhook-timestamp",
    ]);
    expect(await r.text()).toBe("exemplo");
    return new Response(null, { status: 403 });
  });
  const ambiente = { ...e, PAGAMENTOS: { fetch: enviar } };
  const pedido = (extras: Record<string, string>) =>
    new Request("https://teste.example/entrega", {
      method: "POST",
      body: "exemplo",
      headers: {
        "Webhook-Id": "1",
        "Webhook-Timestamp": "1",
        "Webhook-Signature": "exemplo",
        "X-Ignorado": "x",
        ...extras,
      },
    });
  for (const cabecalho of ["Cookie", "Authorization"]) {
    await expect(
      receber(ambiente, "alfa", p, pedido({ [cabecalho]: "exemplo" })),
    ).rejects.toMatchObject({ status: 403 });
  }
  expect(enviar).not.toHaveBeenCalled();
  await expect(receber(ambiente, "alfa", p, pedido({}))).rejects.toMatchObject({
    status: 403,
  });
  expect(enviar).toHaveBeenCalledOnce();
});
it("fronteira de homologação expõe apenas um catálogo fixo sem credencial ou escrita", async () => {
  const isolado: Ambiente = {
    DB: e.DB,
    LIMITE: e.LIMITE,
    AMBIENTE: "teste",
    ORIGENS: origem,
  };
  const url = "https://teste.example/v1/produtos/amostra/planos";
  const r = await amostra(new Request(url), isolado);
  expect(r.status).toBe(200);
  expect(
    ((await r.json()) as { ofertas: Oferta[] }).ofertas[0].valorMenor,
  ).toBe(0);
  for (const req of [
    new Request(url, { method: "POST" }),
    new Request(url + "?cursor=x"),
    new Request(url.replace("planos", "direitos")),
    new Request(url.replace("amostra", "alfa")),
    new Request(url, { headers: { Authorization: "Bearer x" } }),
    new Request(url, { headers: { Cookie: "exemplo=x" } }),
  ]) {
    expect((await amostra(req, isolado)).status).toBe(404);
  }
  expect((await amostra(new Request(url), e)).status).toBe(503);
  expect(
    (await amostra(new Request(url), { ...isolado, AMBIENTE: "producao" }))
      .status,
  ).toBe(503);
});
it("o SDK lê o catálogo público de teste no Worker e bloqueia acesso privado", async () => {
  vi.stubGlobal("fetch", (u: URL, init: RequestInit) =>
    atender(new Request(u, init), e),
  );
  const c = criarCliente({
    produto: "amostra",
    baseUrl: "https://teste.example",
    obterToken: async () => null,
  });
  try {
    expect(await c.listarPlanos()).toMatchObject({
      tipo: "sucesso",
      dados: { produto: "amostra", ofertas: [{ valorMenor: 0, meios: [] }] },
    });
    expect(await c.consultarDireitos()).toMatchObject({
      tipo: "erro",
      codigo: "sessao-ausente",
    });
  } finally {
    c.encerrar();
    vi.unstubAllGlobals();
  }
});
it("I2 e I3 repetem pedido sem gerar duas solicitações", async () => {
  const chave = crypto.randomUUID();
  const a = await pedir("conta/copia", { confirmar: true }, chave);
  const b = await pedir("conta/copia", { confirmar: true }, chave);
  expect(a.status).toBe(200);
  expect(a.body.id).toBeTruthy();
  expect(a.body.id).toBe(b.body.id);
  expect((await pedir("conta/historico")).body.pedidos).toEqual([
    expect.objectContaining({
      id: a.body.id,
      estado: "pendente",
      assunto: "copia",
    }),
  ]);
  expect(
    (await pedir("conta/exclusao", { confirmar: true }, chave)).status,
  ).toBe(409);
});
it("uma URL com credencial não sai do adaptador nem entra no resultado persistido", async () => {
  const chave = crypto.randomUUID();
  const simulador = {
    ...e,
    PAGAMENTOS: {
      fetch: async () =>
        Response.json({
          checkout: p.checkout + "/checkout/x?token=exemplo",
          expiraEm: fim,
        }),
    },
  };
  const resposta = await atender(
    new Request(origem + "/v1/produtos/delta/contratacoes", {
      method: "POST",
      headers: {
        "X-Contexto": "portal",
        "Content-Type": "application/json",
        "Idempotency-Key": chave,
        "X-Request-Id": crypto.randomUUID(),
        Authorization: "Bearer abc",
      },
      body: JSON.stringify(compra),
    }),
    simulador,
  );
  expect(resposta.status).toBe(202);
  expect(await resposta.text()).not.toContain("token=");
  expect(
    await e.DB.prepare("SELECT resultado FROM intencoes WHERE chave=?")
      .bind(chave)
      .first(),
  ).toEqual({ resultado: null });
});
async function pedir(
  rota: string,
  dados?: unknown,
  chave: string = crypto.randomUUID(),
  produto = "alfa",
  token = "abc",
  extra: Record<string, string> = {},
) {
  const r = await atender(
    new Request("https://gestor.example/v1/produtos/" + produto + "/" + rota, {
      method: dados ? "POST" : "GET",
      headers: {
        Origin: origem,
        "X-Contexto": "portal",
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
        "X-Request-Id": crypto.randomUUID(),
        "Idempotency-Key": chave,
        ...extra,
      },
      body: dados ? JSON.stringify(dados) : undefined,
    }),
    e,
  );
  return { status: r.status, body: (await r.json()) as Record<string, any> };
}
it("a administração fixa USD em BRL, rejeita taxa forjada e preserva o total no aceite", async () => {
  const dia = "2026-12-18";
  const { moeda: _moeda, ...config } = p;
  const ptax = { dia, competencia: "2026-12-17", calendario: "ensaio-2026" };
  await e.DB.prepare(
    "UPDATE produtos SET configuracao=? WHERE produto='cambio'",
  )
    .bind(JSON.stringify({ ...config, ptax }))
    .run();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(dia + "T13:00:00Z"));
  const consulta = vi.fn(async () =>
    Response.json({
      value: [
        {
          tipoBoletim: "Fechamento",
          dataHoraCotacao: "2026-12-17 13:00:00.000",
          cotacaoVenda: 5.652,
        },
      ],
    }),
  );
  vi.stubGlobal("fetch", consulta);
  try {
    const post = (rota: string, dados: unknown) =>
      pedir(rota, dados, undefined, "cambio");
    const inicio = { oferta: { ...oferta, versaoOferta: 2 }, baseUSD: 200 };
    const previa = await post("admin/simular", inicio);
    expect(previa.body.valorMenor).toBe(1130);
    const corpo = {
      oferta: previa.body,
      ambiente: "teste",
      confirmar: true,
      motivo: "Conferir câmbio",
    };
    const adulterada = {
      ...previa.body,
      valorMenor: 1000,
      referenciaUSD: { ...previa.body.referenciaUSD, venda: "5" },
    };
    expect(
      (await post("admin/rascunho", { ...corpo, oferta: adulterada })).status,
    ).toBe(409);
    expect((await post("admin/rascunho", corpo)).status).toBe(200);
    expect((await post("admin/publicar", corpo)).status).toBe(200);
    const total = consulta.mock.calls.length;
    const checar = vi.fn(async (req: Request) => {
      const v = (await req.json()) as { oferta: Oferta; contratacao: string };
      expect(v.oferta.valorMenor).toBe(1130);
      expect(v.oferta.moeda).toBe("BRL");
      expect(v.oferta.referenciaUSD).toBeUndefined();
      return Response.json({
        checkout: p.checkout + "/checkout/" + v.contratacao,
        expiraEm: fim,
      });
    });
    retorno.mockImplementationOnce(checar);
    expect(
      (await post("contratacoes", { ...compra, versaoOferta: 2 })).status,
    ).toBe(201);
    expect(checar).toHaveBeenCalledOnce();
    vi.setSystemTime(new Date("2026-12-19T03:00:00Z"));
    expect(
      (await post("contratacoes", { ...compra, versaoOferta: 2 })).status,
    ).toBe(409);
    expect(consulta).toHaveBeenCalledTimes(total);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    retorno.mockClear();
  }
});
it("C3 e P2 calculam calendário e custo sem misturar moedas", () => {
  expect(aniversario("2024-01-31T12:00:00Z", 2, "UTC")).toBe(
    "2024-03-31T12:00:00.000Z",
  );
  expect(custo(5000, "BRL", tarifa, Date.now())?.cobrado).toBe(225);
  expect(custo(5000, "USD", tarifa, Date.now())).toBeNull();
});
it("rejeita prova na fronteira exata", () => {
  expect(
    comprovar(
      {
        objeto: "1",
        autor: "a",
        desafio: "d",
        publicadoEm: inicio,
        publico: true,
        midia: true,
        codigoIsolado: true,
        destino: "x",
      },
      { id: "d", autor: "a", destino: "x", inicio, fim },
      Date.parse(fim),
    ),
  ).toBe(false);
});
it("recusa acesso cruzado, credencial indevida e origem errada", async () => {
  expect((await pedir("direitos", undefined, undefined, "beta")).status).toBe(
    403,
  );
  expect(
    (await pedir("direitos", undefined, undefined, "alfa", "xyz")).status,
  ).toBe(401);
  expect(
    (
      await pedir("planos", undefined, undefined, "alfa", "abc", {
        Origin: "https://outra.example",
      })
    ).status,
  ).toBe(403);
  expect((await pedir("planos")).body.ofertas[0].valorMenor).toBe(5000);
  expect(
    (
      await pedir("assinaturas", undefined, undefined, "alfa", "abc", {
        "X-Contexto": "aplicativo",
      })
    ).status,
  ).toBe(403);
});
it("separa intenção, entrega e crédito. Cancelar preserva acesso. Estorno não ressuscita", async () => {
  const chave = crypto.randomUUID();
  const a = await pedir("contratacoes", compra, chave);
  expect(a.status, JSON.stringify(a)).toBe(201);
  const contrato = a.body.contratacao;
  const b = await pedir("contratacoes", compra, chave);
  expect(b.body.contratacao).toBe(contrato);
  expect(b.body.checkout).toBe(p.checkout + "/checkout/" + contrato);
  const gravado = await e.DB.prepare(
    "SELECT resultado FROM intencoes WHERE id=?",
  )
    .bind(contrato)
    .first<string>("resultado");
  expect(JSON.parse(gravado!)).not.toHaveProperty("checkout");
  expect(b.body.requisicao).not.toBe(a.body.requisicao);
  expect(retorno).toHaveBeenCalledTimes(1);
  expect(
    (await pedir("contratacoes", { ...compra, versaoOferta: 2 }, chave)).status,
  ).toBe(409);
  expect((await pedir("direitos")).body.recursos[0].estado).toBe("ausente");
  const v: Evento = {
    contrato,
    produto: "alfa",
    ambiente: "teste",
    conta: "t",
    provedor: "teste",
    evento: "evt",
    cobranca: "c1",
    tipo: "confirmado",
    moeda: "BRL",
    valorMenor: 5000,
    inicio,
    fim,
  };
  await expect(
    registrar(e, p, "alfa", { ...v, conta: "outra" }),
  ).rejects.toThrow();
  await registrar(e, p, "alfa", v);
  await Promise.all(
    Array.from({ length: 50 }, () => registrar(e, p, "alfa", v)),
  );
  await registrar(e, p, "alfa", { ...v, tipo: "liquidado", evento: "segundo" });
  await Promise.all([processar(e), processar(e)]);
  const d = await pedir("direitos");
  expect(d.body.revisao, JSON.stringify(d)).toBe(1);
  expect(d.body.recursos[0].origens).toHaveLength(1);
  expect(
    (
      await pedir("assinaturas/" + contrato + "/cancelamento", {
        confirmar: true,
      })
    ).body.situacao,
  ).toBe("agendado");
  expect((await pedir("direitos")).body.recursos[0].estado).toBe("ativo");
  await registrar(e, p, "alfa", { ...v, tipo: "estornado", evento: "estorno" });
  await registrar(e, p, "alfa", { ...v, evento: "tardio" });
  await processar(e);
  expect((await pedir("direitos")).body.recursos[0].estado).toBe("revogado");
  expect((await pedir("direitos")).body.revisao).toBe(2);
}, 30000);
it("concilia sem segunda compra e guarda cursor apenas depois do registro", async () => {
  const servico = {
    fetch: async (req: Request) => {
      const { produto, cursor } = (await req.json()) as {
        produto: string;
        cursor: string | null;
      };
      if (produto === "beta") throw Error("sem retorno");
      if (produto === "amostra") throw Error("pagamento desativado");
      return Response.json({ eventos: [], proximo: cursor ? null : "pagina2" });
    },
  };
  await reconciliar({ ...e, PAGAMENTOS: servico });
  expect(
    await e.DB.prepare(
      "SELECT tentativa FROM rodadas WHERE produto='amostra'",
    ).first(),
  ).toBeNull();
  expect(
    await e.DB.prepare(
      "SELECT cursor FROM conciliacao WHERE produto='alfa'",
    ).first("cursor"),
  ).toBe("pagina2");
  expect(
    await e.DB.prepare(
      "SELECT cursor FROM conciliacao WHERE produto='beta'",
    ).first(),
  ).toBeNull();
  expect(
    await e.DB.prepare("SELECT acao FROM auditoria WHERE produto='beta'").first(
      "acao",
    ),
  ).toBe("falha-conciliacao");
  expect(
    await e.DB.prepare(
      "SELECT cursor FROM conciliacao WHERE produto='cambio'",
    ).first("cursor"),
  ).toBe("pagina2");
  await reconciliar({ ...e, PAGAMENTOS: servico });
  expect(
    await e.DB.prepare(
      "SELECT cursor FROM conciliacao WHERE produto='gama'",
    ).first("cursor"),
  ).toBe("pagina2");
});
it("B3 duas tentativas simultâneas, um recibo e resposta estável", async () => {
  const d = await pedir(
    "desafios",
    {
      rede: "teste",
      formato: "texto",
      codigo: "exemplo-ficticio-com-mais-de-22",
    },
    undefined,
    "gama",
  );
  expect(d.status).toBe(201);
  const enviar = (k: string) =>
    pedir(
      "provas",
      { desafio: d.body.desafio, referencia: "objeto" },
      k,
      "gama",
    );
  const ids = [crypto.randomUUID(), crypto.randomUUID()];
  const resultados = await Promise.all(ids.map(enviar));
  const i = resultados.findIndex((x) => x.body.resultado === "concedido");
  expect(
    resultados.filter((x) => x.body.resultado === "concedido"),
  ).toHaveLength(1);
  expect((await enviar(ids[i])).body.recibo).toBe(resultados[i].body.recibo);
  expect(
    (await pedir("direitos", undefined, undefined, "gama")).body.revisao,
  ).toBe(1);
});
it("publica rascunho sob audiência administrativa e preserva versões", async () => {
  const corpo = {
    oferta: { ...oferta, versaoOferta: 2 },
    confirmar: true,
    ambiente: "teste",
    motivo: "Novo ciclo",
  };
  expect((await pedir("admin/rascunho", corpo)).status).toBe(200);
  expect((await pedir("admin/publicar", corpo)).status).toBe(200);
  expect(
    (await pedir("planos")).body.ofertas.map(
      (o: { versaoOferta: number }) => o.versaoOferta,
    ),
  ).toEqual([2]);
  expect((await pedir("admin/painel")).body.auditoria).toHaveLength(2);
});
it("reagendamento respeita produto, limite, chave e ambiente sem conceder direitos", async () => {
  const motivo = {
    ambiente: "teste",
    confirmar: true,
    motivo: "Conferir registros",
  };
  // Os registros ficam em revisão, sem simular confirmação do provedor.
  for (const produto of ["delta", "gama"]) {
    await e.DB.batch(
      Array.from({ length: 11 }, (_, i) =>
        e.DB.prepare(
          "INSERT INTO eventos VALUES('teste','teste','t',?,?,?,'revisao',?,3)",
        ).bind(produto + i, JSON.stringify({ produto }), inicio, inicio),
      ),
    );
  }
  const rota = "admin/reconciliar";
  expect(
    (await pedir(rota, { ...motivo, ambiente: "producao" }, undefined, "delta"))
      .status,
  ).toBe(400);
  const chave = crypto.randomUUID();
  for (let i = 0; i < 2; i++)
    expect((await pedir(rota, motivo, chave, "delta")).body.reagendados).toBe(
      10,
    );
  const contagem = async (produto: string) =>
    e.DB.prepare(
      "SELECT COUNT(*) AS n FROM eventos WHERE json_extract(dados,'$.produto')=? AND estado='revisao'",
    )
      .bind(produto)
      .first("n");
  expect(await contagem("delta")).toBe(1);
  expect(await contagem("gama")).toBe(11);
  // A referência persistida devolve o registro incompleto à revisão sem travar a fila.
  await processar(e);
  expect(await contagem("delta")).toBe(11);
  expect(
    await e.DB.prepare(
      "SELECT COUNT(*) AS n FROM direitos WHERE produto='delta'",
    ).first("n"),
  ).toBe(0);
  expect(
    (await pedir("admin/painel", undefined, undefined, "delta")).body.auditoria,
  ).toHaveLength(1);
});

/** Monta uma intenção antiga em D1 sem depender de pagamentos ou relógio externo. */
async function produtoMP(produto: string) {
  const politica = {
    ...p,
    provedor: "mercadopago",
    conta: "123",
    checkout: origemMP,
  };
  const db = e.DB;
  await db.batch([
    db
      .prepare("INSERT INTO produtos VALUES(?,1,?,1)")
      .bind(produto, JSON.stringify(politica)),
    db
      .prepare(
        "INSERT INTO vinculos SELECT ?,emissor,sujeito,titular,papel FROM vinculos WHERE produto='alfa'",
      )
      .bind(produto),
    db
      .prepare("INSERT INTO ofertas VALUES(?,'pro','anual',1,?,?,NULL)")
      .bind(produto, JSON.stringify(oferta), inicio),
  ]);
  return politica;
}

async function intencaoMP(produto: string, cobranca: string) {
  const politica = await produtoMP(produto);
  const contrato = crypto.randomUUID();
  const db = e.DB;
  await db.batch([
    db
      .prepare(
        "INSERT INTO contratos VALUES(?,'titular',?,'pro','anual',1,'pix',?,'pendente',NULL,NULL,'manual')",
      )
      .bind(produto, contrato, inicio),
    db
      .prepare(
        "INSERT INTO avulsos VALUES(?,?,'teste','mercadopago','123','UTC',NULL,NULL,?,0)",
      )
      .bind(produto, contrato, inicio),
  ]);
  const leitura = {
    situacao: "confirmado",
    contrato,
    cobranca,
    conta: "123",
    valorMenor: 5000,
    meio: "pix",
    inicio: new Date().toISOString(),
  };
  const consultar = async (v: unknown) => {
    await db
      .prepare("UPDATE avulsos SET proxima=? WHERE produto=?")
      .bind(inicio, produto)
      .run();
    await conciliarAvulsos(
      { ...e, PAGAMENTOS: { fetch: async () => Response.json(v) } },
      politica,
      produto,
      (evento) => registrar(e, politica, produto, evento),
    );
  };
  const estado = () =>
    db
      .prepare(
        `SELECT c.estado,a.falhas,a.cobranca,
    (SELECT count(*) FROM direitos WHERE produto=c.produto AND revogado IS NULL) AS ativos
    FROM contratos c JOIN avulsos a ON a.produto=c.produto AND a.contrato=c.id WHERE c.produto=?`,
      )
      .bind(produto)
      .first();
  return { consultar, estado, leitura };
}

it("recupera retorno perdido depois do POST, com um único envio e um único crédito", async () => {
  const produto = "mp-retorno",
    chave = crypto.randomUUID(),
    politica = await produtoMP(produto);
  const anterior = e.PAGAMENTOS;
  const enviar = vi.fn(async () => {
    throw Error("conteudo-privado");
  });
  e.PAGAMENTOS = { fetch: enviar };
  try {
    const iniciar = () => pedir("contratacoes", compra, chave, produto);
    const r = await iniciar();
    expect(r.status).toBe(202);
    const contrato = r.body.operacao;
    expect((await iniciar()).body.operacao).toBe(contrato);
    expect(
      (await pedir("contratacoes", compra, undefined, produto)).status,
    ).toBe(409);
    expect(
      await e.DB.prepare("SELECT acao,motivo FROM auditoria WHERE produto=?")
        .bind(produto)
        .first(),
    ).toEqual({ acao: "checkout-incerto", motivo: contrato });
    const leitura = {
      situacao: "confirmado",
      contrato,
      cobranca: "715",
      conta: "123",
      valorMenor: 5000,
      meio: "pix",
      inicio: new Date().toISOString(),
    };
    await e.DB.prepare("UPDATE avulsos SET proxima=? WHERE produto=?")
      .bind(inicio, produto)
      .run();
    const env = {
      ...e,
      PAGAMENTOS: { fetch: async () => Response.json(leitura) },
    };
    const recuperar = () =>
      conciliarAvulsos(env, politica, produto, (v) =>
        registrar(env, politica, produto, v),
      );
    await Promise.all([recuperar(), recuperar()]);
    await Promise.all([processar(env), processar(env)]);
    expect((await iniciar()).status).toBe(409);
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(
      (await pedir("direitos", undefined, undefined, produto)).body,
    ).toMatchObject({ revisao: 1, recursos: [{ estado: "ativo" }] });
  } finally {
    e.PAGAMENTOS = anterior;
  }
}, 30000);

it("recupera recusa legada parada, sem conceder por ação do administrador", async () => {
  const produto = "mp-legado";
  const a = await intencaoMP(produto, "716");
  await e.DB.batch([
    e.DB.prepare("UPDATE contratos SET estado='recusado' WHERE produto=?").bind(
      produto,
    ),
    e.DB.prepare(
      "UPDATE avulsos SET proxima='9999-12-31T00:00:00.000Z' WHERE produto=?",
    ).bind(produto),
  ]);
  const recuperar = await pedir(
    "admin/reconciliar",
    { ambiente: "teste", confirmar: true, motivo: "conferir legado" },
    undefined,
    produto,
  );
  expect(recuperar.body.reagendados).toBe(1);
  expect(await a.estado()).toMatchObject({ estado: "recusado", ativos: 0 });
  await a.consultar(a.leitura);
  await processar(e);
  expect(await a.estado()).toMatchObject({ estado: "ativo", ativos: 1 });
}, 30000);

it("não presume recusa em busca vazia, audita e recupera aprovação tardia sem cobrar novamente", async () => {
  const produto = "mp-atraso";
  const { consultar, estado, leitura } = await intencaoMP(produto, "710");
  for (let n = 1; n <= 6; n++) await consultar({ situacao: "sem-pagamento" });
  expect(await estado()).toMatchObject({
    estado: "pendente",
    falhas: 6,
    cobranca: null,
    ativos: 0,
  });
  const painel = await pedir("admin/painel", undefined, undefined, produto);
  expect(painel.body.divergencias).toContainEqual({
    estado: "revisao",
    quantidade: 1,
  });
  expect(painel.body.auditoria[0]).toMatchObject({
    acao: "revisao-avulso",
    motivo: leitura.contrato + "/6/sem-pagamento",
  });
  const recuperar = await pedir(
    "admin/reconciliar",
    { ambiente: "teste", confirmar: true, motivo: "verificar retorno" },
    undefined,
    produto,
  );
  expect(recuperar.body.reagendados).toBe(1);
  expect(await estado()).toMatchObject({ falhas: 0, ativos: 0 });
  await consultar(leitura);
  await processar(e);
  expect(await estado()).toMatchObject({
    estado: "ativo",
    cobranca: "710",
    ativos: 1,
  });
}, 30000);

it("isola intenções, reverte reserva interrompida e recusa outra cobrança para o mesmo contrato", async () => {
  const a = await intencaoMP("mp-isolar", "711");
  const b = await intencaoMP("mp-outra", "712");
  await a.consultar(b.leitura);
  expect(await a.estado()).toMatchObject({ cobranca: null, falhas: 1 });
  expect(await b.estado()).toMatchObject({ cobranca: null, falhas: 0 });
  await e.DB.prepare(
    "CREATE TRIGGER interromper BEFORE INSERT ON eventos WHEN NEW.evento='711-confirmado' BEGIN SELECT RAISE(ABORT,'interrupcao'); END",
  ).run();
  try {
    await a.consultar(a.leitura);
  } finally {
    await e.DB.prepare("DROP TRIGGER interromper").run();
  }
  expect(await a.estado()).toMatchObject({
    cobranca: null,
    falhas: 2,
    ativos: 0,
  });
  await a.consultar(a.leitura);
  await a.consultar({ ...a.leitura, cobranca: "713" });
  await processar(e);
  expect(await a.estado()).toMatchObject({
    cobranca: "711",
    falhas: 1,
    ativos: 1,
  });
  expect(await b.estado()).toMatchObject({ cobranca: null, ativos: 0 });
}, 30000);

it("recupera falha de aplicação sem duplicar direito nem perder o evento", async () => {
  const produto = "mp-retomar",
    a = await intencaoMP(produto, "717");
  await a.consultar(a.leitura);
  await e.DB.prepare(
    "CREATE TRIGGER falhar_efeito BEFORE INSERT ON direitos WHEN NEW.produto='mp-retomar' BEGIN SELECT RAISE(ABORT,'falhou'); END",
  ).run();
  try {
    await Promise.all([processar(e), processar(e)]);
  } finally {
    await e.DB.prepare("DROP TRIGGER falhar_efeito").run();
  }
  expect(await a.estado()).toMatchObject({
    estado: "pendente",
    cobranca: "717",
    ativos: 0,
  });
  expect(
    await e.DB.prepare(
      "SELECT tentativas,estado FROM eventos WHERE evento='717-confirmado'",
    ).first(),
  ).toEqual({ tentativas: 1, estado: "pendente" });
  await e.DB.prepare(
    "UPDATE eventos SET proxima_tentativa=? WHERE evento='717-confirmado'",
  )
    .bind(inicio)
    .run();
  await processar(e);
  expect(await a.estado()).toMatchObject({ estado: "ativo", ativos: 1 });
  const trilha = await e.DB.prepare(
    "SELECT acao,motivo FROM auditoria WHERE produto=? ORDER BY id",
  )
    .bind(produto)
    .all();
  expect(trilha.results).toEqual([
    { acao: "falha-aplicacao", motivo: a.leitura.contrato + "/confirmado/1" },
    { acao: "evento-processado", motivo: a.leitura.contrato + "/confirmado/2" },
  ]);
}, 30000);

it("não diz que aplicou a aprovação quando o contrato foi encerrado sem crédito", async () => {
  const produto = "mp-encerrado",
    a = await intencaoMP(produto, "718");
  await a.consultar(a.leitura);
  await e.DB.prepare("UPDATE contratos SET estado='encerrado' WHERE produto=?")
    .bind(produto)
    .run();
  await processar(e);
  expect(await a.estado()).toMatchObject({ estado: "encerrado", ativos: 0 });
  expect(
    await e.DB.prepare(
      "SELECT estado FROM eventos WHERE evento='718-confirmado'",
    ).first("estado"),
  ).toBe("revisao");
  expect(
    await e.DB.prepare("SELECT acao FROM auditoria WHERE produto=?")
      .bind(produto)
      .first("acao"),
  ).toBe("efeito-em-revisao");
});

it("estorno durável antes do processamento impede até concessão transitória", async () => {
  const a = await intencaoMP("mp-reversao", "714");
  await a.consultar(a.leitura);
  await a.consultar({ ...a.leitura, situacao: "estornado" });
  await processar(e);
  expect(await a.estado()).toMatchObject({ estado: "encerrado", ativos: 0 });
  expect(
    await e.DB.prepare(
      "SELECT COUNT(*) AS n FROM direitos WHERE produto='mp-reversao'",
    ).first("n"),
  ).toBe(0);
}, 30000);

/** APO1–6. Uma mesma quantia percorre o mesmo fluxo financeiro com efeitos diferentes. */
it.each(["dispensar", "receber", "inversao"])(
  "apoio %s sem plano, sem cobrança repetida e com reversão isolada",
  async (modo) => {
    const produto = "apoio-" + modo,
      politica = await produtoMP(produto),
      db = e.DB;
    const apoio = {
      produto,
      ambiente: "teste",
      canal: "web",
      publicado: true,
      autorizacoes: {
        juridica: true,
        fiscal: true,
        loja: true,
        provedor: true,
      },
      politica: {
        versaoPolitica: 1,
        moeda: "BRL",
        gratuito: "Leitura",
        uso: "Arquivo",
        finalidade: "Acervo",
        contestacao: "Suporte",
        devolucao: "Solicitar",
        meios: [{ meio: "pix", minimo: 200, maximo: 5000 }],
        faixas: [
          { piso: 300, periodo: "mensal", recurso: "caderno" },
          { piso: 1500, periodo: "anual", recurso: "caderno" },
        ],
      },
    };
    const configurar = (a: unknown) =>
      db
        .prepare(
          "UPDATE produtos SET configuracao=?,revisao=revisao+1 WHERE produto=?",
        )
        .bind(JSON.stringify({ ...politica, apoio: a }), produto)
        .run();
    const listar = async () =>
      (await pedir("apoios", undefined, undefined, produto)).body;
    const chave = crypto.randomUUID(),
      anterior = e.PAGAMENTOS;
    const enviar = vi.fn(async (req: Request) => {
      const v = (await req.json()) as any;
      expect(v.oferta).toEqual({
        valorMenor: 1500,
        moeda: "BRL",
        renovacao: "nenhuma",
        periodo: "avulso",
      });
      if (modo === "inversao") throw Error("retorno perdido");
      const preferencia = "123-" + crypto.randomUUID();
      return Response.json({
        preferencia,
        expiraEm: fim,
        checkout: origemMP + "/checkout/v1/redirect?pref_id=" + preferencia,
      });
    });
    e.PAGAMENTOS = { fetch: enviar };
    try {
      await configurar({ ...apoio, autorizacoes: {} });
      expect(await listar()).toMatchObject({ itens: [] });
      expect((await listar()).canal).toBeUndefined();
      await configurar(apoio);
      const { aceite } = (await listar()).canal;
      const dados = {
        meio: "pix",
        valorMenor: 1500,
        moeda: "BRL",
        versaoPolitica: 1,
        aceite,
        confirmar: true,
        ...(modo === "dispensar"
          ? { escolha: modo }
          : { escolha: "receber", piso: 1500 }),
      };
      const criar = (patch = {}, k: string = chave) =>
        pedir("apoios", { ...dados, ...patch }, k, produto);
      for (const patch of [
        { versaoPolitica: 2 },
        { piso: 300 },
        { aceite: "0".repeat(64) },
        { valorMenor: 99 },
      ])
        expect((await criar(patch)).status).toBe(409);
      expect(enviar).not.toHaveBeenCalled();
      const primeiro = await criar();
      expect(primeiro.status).toBe(modo === "inversao" ? 202 : 201);
      const contrato = primeiro.body.contratacao ?? primeiro.body.operacao;
      expect((await criar()).status).toBe(primeiro.status);
      expect((await criar({ valorMenor: 1501 })).status).toBe(409);
      expect((await criar({}, crypto.randomUUID())).status).toBe(409);
      expect(enviar).toHaveBeenCalledTimes(1);
      // A retomada pelo SDK não emite um segundo POST ao serviço privado.
      const cliente = criarCliente({
        produto,
        perfil: "portal",
        baseUrl: "https://gestor.example",
        obterToken: async () => "abc",
        origensCheckout: [origemMP],
      });
      vi.stubGlobal("fetch", (u: URL, init: RequestInit) =>
        atender(new Request(u, init), e),
      );
      try {
        expect(await cliente.consultarApoios()).toMatchObject({
          tipo: "sucesso",
          dados: { itens: [{ referencia: contrato }] },
        });
        expect(
          await cliente.criarApoio(
            dados as import("../src/sdk").Modelos["Apoiar"],
            { chave },
          ),
        ).toMatchObject({ tipo: modo === "inversao" ? "pendente" : "sucesso" });
        expect(enviar).toHaveBeenCalledTimes(1);
      } finally {
        cliente.encerrar();
        vi.unstubAllGlobals();
      }
      expect((await listar()).itens[0]).toMatchObject({
        pagamento: "pendente",
        referencia: contrato,
      });
      expect(
        (await pedir("assinaturas", undefined, undefined, produto)).body.itens,
      ).toEqual([]);
      await configurar(undefined);
      if (modo !== "inversao") expect((await criar()).status).toBe(409);
      const pagamento = {
        contrato,
        conta: "123",
        cobranca:
          modo === "inversao" ? "897" : modo === "dispensar" ? "898" : "899",
        inicio: new Date().toISOString(),
        meio: "pix",
        valorMenor: 1500,
      };
      const consultar = async (situacao: string, valorMenor = 1500) => {
        await db
          .prepare("UPDATE avulsos SET proxima=? WHERE produto=?")
          .bind(inicio, produto)
          .run();
        const env = {
          ...e,
          PAGAMENTOS: {
            fetch: async () =>
              Response.json({ ...pagamento, situacao, valorMenor }),
          },
        };
        await conciliarAvulsos(env, politica, produto, async (v) => {
          await Promise.all([
            registrar(env, politica, produto, v),
            registrar(env, politica, produto, v),
          ]);
          await Promise.all([processar(env, v), processar(env, v)]);
        });
      };
      await consultar("confirmado", 1499);
      expect((await listar()).itens[0].pagamento).toBe("pendente");
      if (modo === "inversao") await consultar("estornado");
      await consultar("confirmado");
      const direitos = async () =>
        (await pedir("direitos", undefined, undefined, produto)).body;
      expect((await direitos()).revisao).toBe(modo === "receber" ? 1 : 0);
      const recibo = (await listar()).itens[0];
      expect(recibo.efeito).toBe(
        modo === "receber"
          ? "concedido"
          : modo === "dispensar"
            ? "dispensado"
            : "revertido",
      );
      if (modo === "receber") {
        expect(recibo.fim).toBe(aniversario(pagamento.inicio, 12, "UTC"));
        expect((await direitos()).recursos[0].origens[0].tipo).toBe("apoio");
      }
      await db
        .prepare(
          "INSERT INTO direitos VALUES(?,'titular','caderno','outra-origem','bonus','leitura',?,?,NULL,'1')",
        )
        .bind(produto, inicio, fim)
        .run();
      await consultar("estornado");
      expect((await listar()).itens[0]).toMatchObject({
        pagamento: "estornado",
        efeito: "revertido",
      });
      expect((await direitos()).revisao).toBe(modo === "receber" ? 3 : 1);
      expect((await direitos()).recursos[0].origens).toEqual([
        expect.objectContaining({ referencia: "outra-origem" }),
      ]);
      expect(
        (await pedir("planos", undefined, undefined, produto)).body.ofertas,
      ).toHaveLength(1);
    } finally {
      e.PAGAMENTOS = anterior;
    }
  },
  30000,
);

/** MP1–3. Só a borda HTTP do provedor é fictícia. O binding, o verificador e D1 são exercitados. */
it.each(["pix", "cartao"])(
  "Checkout Pro %s, vigência manual, deduplicação e estorno",
  async (meio) => {
    const produto = "mp-" + meio;
    const politica = {
      ...p,
      provedor: "mercadopago",
      conta: "123",
      checkout: origemMP,
      tarifas: { pix: tarifa, cartao: tarifa },
    };
    const cofre = {
      AMBIENTE: "teste",
      MP_ACCESS_TOKEN_TESTE:
        meio === "pix" ? "APP_USR-ficticio" : "TEST-ficticio",
      MP_WEBHOOK_SECRET_TESTE: "somente-ensaio-local",
      MP_VENDEDOR_TESTE: "123",
    };
    await e.DB.prepare("INSERT INTO produtos VALUES(?,1,?,1)")
      .bind(produto, JSON.stringify(politica))
      .run();
    await e.DB.prepare(
      "INSERT INTO vinculos SELECT ?,emissor,sujeito,titular,papel FROM vinculos WHERE produto='alfa'",
    )
      .bind(produto)
      .run();
    const periodo = meio === "pix" ? "anual" : "mensal";
    await e.DB.prepare("INSERT INTO ofertas VALUES(?,'pro',?,1,?,?,NULL)")
      .bind(
        produto,
        periodo,
        JSON.stringify({ ...oferta, oferta: periodo, periodo, meios: [meio] }),
        inicio,
      )
      .run();
    const servico = e.PAGAMENTOS;
    e.PAGAMENTOS = { fetch: (req) => mp.fetch(req, cofre) };
    const pref = "123-" + crypto.randomUUID();
    const url = origemMP + "/checkout/v1/redirect?pref_id=" + pref;
    let chamadas = 0;
    let omitirDaBusca = false;
    const pg = {
      id: 555,
      collector_id: 123,
      live_mode: false,
      external_reference: "",
      transaction_amount: 50,
      transaction_amount_refunded: 0,
      currency_id: "BRL",
      payment_type_id: meio === "pix" ? "bank_transfer" : "credit_card",
      payment_method_id: meio === "pix" ? "pix" : "visa",
      installments: 1,
      date_approved: "",
      status: "approved",
    };
    if (meio === "cartao") pg.id = 556;
    const rede = vi.fn(async (u: string, op: RequestInit) => {
      if (u === "https://api.mercadolibre.com/users/me") {
        expect(op.method).toBe("GET");
        expect(op.redirect).toBe("error");
        return Response.json({
          id: 123,
          site_id: "MLB",
          country_id: "BR",
          tags: ["test_user"],
        });
      }
      expect(new URL(u).origin).toBe("https://api.mercadopago.com");
      expect(op.redirect).toBe("error");
      if (u.endsWith("/payment_methods"))
        return Response.json([
          { id: "pix", payment_type_id: "bank_transfer", status: "active" },
          { id: "visa", payment_type_id: "credit_card", status: "active" },
        ]);
      if (u.endsWith("/checkout/preferences")) {
        chamadas++;
        const corpo = JSON.parse(String(op.body));
        expect(corpo.items[0]).toMatchObject({
          unit_price: 50,
          currency_id: "BRL",
          quantity: 1,
        });
        expect(corpo.payment_methods.excluded_payment_types).toEqual([
          { id: meio === "pix" ? "credit_card" : "bank_transfer" },
        ]);
        pg.external_reference = corpo.external_reference;
        pg.date_approved = new Date().toISOString();
        return Response.json(
          {
            id: pref,
            collector_id: 123,
            init_point: url,
            external_reference: pg.external_reference,
          },
          { status: 201 },
        );
      }
      if (u.includes("/payments/search?"))
        return Response.json(
          omitirDaBusca
            ? { paging: { total: 0 }, results: [] }
            : { paging: { total: 1 }, results: [pg] },
        );
      expect(u.endsWith("/v1/payments/" + pg.id)).toBe(true);
      return Response.json(pg);
    });
    vi.stubGlobal("fetch", rede);
    try {
      const chave = crypto.randomUUID(),
        entrada = { ...compra, oferta: periodo, meio };
      const criar = () => pedir("contratacoes", entrada, chave, produto);
      expect(await criar()).toMatchObject({
        status: 201,
        body: { checkout: url },
      });
      expect((await criar()).body.checkout).toBe(url);
      expect(chamadas).toBe(1);
      const reqid = crypto.randomUUID(),
        ts = Date.now();
      const assinatura = createHmac("sha256", cofre.MP_WEBHOOK_SECRET_TESTE)
        .update("id:" + pg.id + ";request-id:" + reqid + ";ts:" + ts + ";")
        .digest("hex");
      const avisar = (v = assinatura) =>
        atender(
          new Request(
            "https://gestor.example/v1/produtos/" +
              produto +
              "/webhook/mercadopago?type=payment&data.id=" +
              pg.id,
            {
              method: "POST",
              headers: {
                "content-type": "application/json",
                "x-request-id": reqid,
                "x-signature": "ts=" + ts + ",v1=" + v,
              },
              body: JSON.stringify({
                data: { id: String(pg.id) },
                live_mode: false,
                type: "payment",
              }),
            },
          ),
          e,
        );
      const creditos = () =>
        e.DB.prepare(
          "SELECT COUNT(*) AS n FROM direitos WHERE produto=? AND revogado IS NULL",
        )
          .bind(produto)
          .first<number>("n");
      expect((await avisar("0".repeat(64))).status).toBe(403);
      expect(rede).toHaveBeenCalledTimes(3);
      pg.live_mode = true;
      expect((await avisar()).status).toBe(403);
      pg.live_mode = false;
      pg.collector_id = 777;
      expect((await avisar()).status).toBe(403);
      pg.collector_id = 123;
      pg.status = "rejected";
      expect((await avisar()).status).toBe(200);
      pg.status = "pending";
      expect((await avisar()).status).toBe(200);
      expect(
        await e.DB.prepare(
          "SELECT COUNT(*) AS n FROM avisos_avulsos WHERE produto=?",
        )
          .bind(produto)
          .first("n"),
      ).toBe(2);
      pg.status = "approved";
      const aprovadaEm = pg.date_approved;
      pg.date_approved = aprovadaEm.slice(0, 19);
      expect((await avisar()).status).toBe(503);
      pg.date_approved = aprovadaEm;
      pg.transaction_amount = 49.99;
      expect((await avisar()).status).toBe(409);
      pg.transaction_amount = 50;
      expect(await creditos()).toBe(0);
      if (meio === "pix") {
        // Primeira entrega perdida. A consulta por referência recupera a confirmação.
        await e.DB.prepare("UPDATE avulsos SET proxima=? WHERE produto=?")
          .bind(inicio, produto)
          .run();
        await conciliarAvulsos(e, politica, produto, (v) =>
          registrar(e, politica, produto, v),
        );
        await processar(e);
        expect(await creditos()).toBe(1);
      }
      const resultados = await Promise.all([avisar(), avisar()]);
      expect(resultados.map((r) => r.status)).toEqual([200, 200]);
      expect(await creditos()).toBe(1);
      expect((await avisar()).status).toBe(200);
      await processar(e);
      expect(await creditos()).toBe(1);
      expect(
        await e.DB.prepare("SELECT fim FROM direitos WHERE produto=?")
          .bind(produto)
          .first("fim"),
      ).toBe(
        aniversario(pg.date_approved, periodo === "mensal" ? 1 : 12, p.fuso),
      );
      expect((await criar()).status).toBe(409);
      pg.transaction_amount_refunded = 1;
      expect((await avisar()).status).toBe(503);
      const cancelar = await pedir(
        "assinaturas/" + pg.external_reference + "/cancelamento",
        { confirmar: true },
        undefined,
        produto,
      );
      expect(cancelar.body.situacao).toBe("agendado");
      expect(await creditos()).toBe(1);
      expect(
        (await pedir("contratacoes", entrada, undefined, produto)).status,
      ).toBe(409);
      pg.status = "refunded";
      pg.transaction_amount_refunded = 50;
      if (meio === "pix") {
        omitirDaBusca = true;
        await e.DB.prepare("UPDATE avulsos SET proxima=? WHERE produto=?")
          .bind(inicio, produto)
          .run();
        await conciliarAvulsos(e, politica, produto, (v) =>
          registrar(e, politica, produto, v),
        );
        await processar(e);
        expect(await creditos()).toBe(0);
      }
      expect((await avisar()).status).toBe(200);
      expect(await creditos()).toBe(0);
      await processar(e);
      expect(await creditos()).toBe(0);
      pg.status = "approved";
      pg.transaction_amount_refunded = 0;
      await avisar();
      await processar(e);
      expect(await creditos()).toBe(0);
    } finally {
      e.PAGAMENTOS = servico;
      vi.unstubAllGlobals();
    }
  },
  30000,
);

it("I2 substitui o desafio anterior e vincula uma vez sem reutilizar a prova", async () => {
  const produto = "vinculo-teste";
  await produtoMP(produto);
  await e.DB.prepare("DELETE FROM vinculos WHERE produto=? AND emissor=?")
    .bind(produto, "https://securetoken.google.com/aplicativo")
    .run();
  const anterior = e.IDENTIDADE!;
  const posse = vi.fn(async (req: Request) => {
    const { desafio } = (await req.json()) as { desafio: string };
    return Response.json({
      sub: "outro",
      forte: true,
      valido: true,
      desafio,
      projeto: p.projeto,
      ambiente: "teste",
    });
  });
  e.IDENTIDADE = {
    fetch: (req) =>
      req.url.endsWith("/posse") ? posse(req) : anterior.fetch(req),
  };
  try {
    const iniciar = async () =>
      (await pedir("conta/vincular", { confirmar: true }, undefined, produto))
        .body.desafio;
    const confirmar = (desafio: string) =>
      pedir("conta/confirmar", { desafio, prova: "teste" }, undefined, produto);
    const um = await iniciar(),
      dois = await iniciar();
    expect((await confirmar(um)).status).toBe(409);
    expect(posse).not.toHaveBeenCalled();
    expect((await confirmar(dois)).status).toBe(200);
    expect((await confirmar(dois)).status).toBe(409);
    expect(posse).toHaveBeenCalledOnce();
    expect((await confirmar(await iniciar())).status).toBe(409);
  } finally {
    e.IDENTIDADE = anterior;
  }
});
it("B3 recusa evidência se a campanha foi retirada durante a verificação", async () => {
  const produto = "acao-teste";
  await produtoMP(produto);
  const d = await pedir(
    "desafios",
    { rede: "teste", formato: "texto", codigo: "acao-ficticia-com-mais-de-22" },
    undefined,
    produto,
  );
  const anterior = e.PROVAS!;
  e.PROVAS = {
    async fetch(req) {
      await e.DB.prepare(
        "UPDATE produtos SET configuracao=json_remove(configuracao,'$.bonus'),revisao=revisao+1 WHERE produto=?",
      )
        .bind(produto)
        .run();
      const prova = await anterior.fetch(req);
      return Response.json({
        ...((await prova.json()) as object),
        objeto: "post-acao-teste",
      });
    },
  };
  try {
    const resposta = await pedir(
      "provas",
      { desafio: d.body.desafio, referencia: "exemplo" },
      undefined,
      produto,
    );
    expect(resposta.body.resultado).toBe("recusado");
    expect(
      (await pedir("direitos", undefined, undefined, produto)).body.revisao,
    ).toBe(0);
  } finally {
    e.PROVAS = anterior;
  }
});

import { lerArquivo } from "../src/worker/arquivos";
import { par } from "./chaves";
import { publicar } from "../src/worker/publicar";
import { medidas, leitorPublico } from "../src/sdk/publico";
import { gerarHashHibrido } from "../src/sdk/documento";
import { criarRevalidador, verificarComprovante } from "../src/sdk/hibrida";
import { reservarDocumento } from "../src/worker/identidade/documento";
import { politica } from "../src/worker/ambiente";

const produtoH = "atelie";
const h = {
  exigirCpf: false,
  modoRevalidacao: "temporaria" as const,
  limiteRevogacaoSegundos: 60,
  atrasoMaximoSegundos: 30,
};
async function prepararHibrida() {
  await e.DB.batch([
    e.DB.prepare("INSERT OR IGNORE INTO produtos VALUES('atelie',1,?,1)").bind(
      JSON.stringify(p),
    ),
    e.DB.prepare(
      "INSERT OR IGNORE INTO ofertas VALUES('atelie','pro','anual',1,?,?,NULL)",
    ).bind(JSON.stringify(oferta), inicio),
    e.DB.prepare(
      "INSERT OR IGNORE INTO vinculos SELECT 'atelie',emissor,sujeito,titular,papel FROM vinculos WHERE produto='alfa' AND titular='titular'",
    ),
  ]);
  const raiz = await par("raiz"),
    chave = await par("primeira"),
    agora = Date.now();
  const r = {
    origem,
    ambiente: "teste" as const,
    produto: produtoH,
    raiz: raiz.publica,
  };
  const op = {
    agora,
    expira: agora + 120000,
    revisao: 7,
    raiz: raiz.privada,
    chaves: [chave.publica],
  };
  const pub = await publicar(e, r, op);
  return { r, op, pub, chave };
}
it("PUB1–3 valida assinatura, escopo, revisão, publicação parcial, rotação e vencimento", async () => {
  const { r, op, pub } = await prepararHibrida();
  let arquivos = pub.textos,
    tempo = op.agora;
  const obter = vi.fn(async (u: RequestInfo | URL, init?: RequestInit) => {
    expect(init?.credentials).toBe("omit");
    expect(init?.headers).toBeUndefined();
    return new Response(arquivos.get(String(u).split("/atelie/")[1]) ?? "{}", {
      headers: { "content-type": "application/json" },
    });
  });
  const ler = leitorPublico(r, obter, () => tempo);
  expect((await ler()).ofertas).toHaveLength(1);
  expect([...arquivos.values()].join("")).not.toMatch(
    /usuario|titular|idPessoa|idAutenticacao|cpf|checkout|conta|portal|assinatura|consultaHibrida/i,
  );
  await ler();
  expect(obter).toHaveBeenCalledTimes(3);
  const nova = await par("segunda");
  const prox = await publicar(e, r, {
    ...op,
    revisao: 8,
    chaves: [...op.chaves, nova.publica],
  });
  arquivos = new Map(prox.textos);
  arquivos.delete("revisoes/8/chaves.json");
  expect((await ler(8)).revisao).toBe(7);
  arquivos = prox.textos;
  expect((await ler(8)).chaves).toHaveLength(2);
  arquivos = pub.textos;
  expect((await ler(9)).revisao).toBe(8);
  await expect(
    leitorPublico(
      { ...r, origem: "https://outra.example" },
      obter,
      () => tempo,
    )(),
  ).rejects.toThrow();
  arquivos = new Map(pub.textos);
  arquivos.set(
    "revisoes/7/catalogo.json",
    arquivos.get("revisoes/7/catalogo.json") + " ",
  );
  await expect(leitorPublico(r, obter, () => tempo)()).rejects.toThrow();
  arquivos.set("manifesto.json", "{}");
  tempo = op.expira;
  await expect(ler()).rejects.toThrow();
});
it("POL1–4, APIH1–3, uma autenticação, decisão atual, assinatura, reuso, atraso e revogação em D1", async () => {
  const { pub, chave } = await prepararHibrida();
  const arquivo = JSON.stringify({
    tipo: "configuracao",
    formato: "1.1",
    produto: produtoH,
    ambiente: "teste",
    revisao: 2,
    requer: ["consulta-hibrida-v1"],
    geradoEm: inicio,
    dados: { politica: { ...p, consultaHibrida: h } },
  });
  const manifesto = {
    produto: produtoH,
    caminho: "configuracao.json",
    destino: "teste",
    versao: "1.1",
    revisao: 2,
    midia: "application/json",
    ...(await medidas(arquivo)),
  };
  let atraso = 30;
  e.HIBRIDA = {
    atelie: {
      limiteSegundos: 60,
      origemAutorizada: async (m) => m.sha256 === manifesto.sha256,
      aferir: async () => ({
        atrasoSegundos: atraso,
        validoAte: Date.now() + 60000,
      }),
      emissao: {
        kid: "primeira",
        privada: chave.privada,
        conjunto: pub.conjunto,
      },
    },
  };
  await expect(
    lerArquivo(
      new TextEncoder().encode(arquivo),
      manifesto,
      async () => true,
      "1.0",
    ),
  ).rejects.toThrow();
  for (const invalida of [
    { ...h, atrasoMaximoSegundos: 31 },
    { ...h, exigirCpf: "sim" },
    { ...h, config: true },
    { modoRevalidacao: "online" },
  ]) {
    expect(() =>
      politica({ ...p, consultaHibrida: invalida } as Politica, "teste"),
    ).toThrow();
  }
  const configurar = (confirmar: boolean) =>
    pedir(
      "admin/configuracao",
      { anterior: 1, arquivo, manifesto, confirmar },
      undefined,
      produtoH,
    );
  expect((await configurar(true)).status).toBe(409);
  expect((await configurar(false)).body).toMatchObject({
    aplicada: false,
    revisao: 2,
  });
  expect((await configurar(true)).body).toMatchObject({ aplicada: true });
  expect((await configurar(true)).status).toBe(409);
  expect((await pedir("resumo")).status).toBe(404);
  const app = () =>
    pedir("comprovante", undefined, undefined, produtoH, "abc", {
      "X-Contexto": "aplicativo",
    });
  expect((await app()).body.prova).toBeUndefined();
  expect(
    (await pedir("comprovante", undefined, undefined, produtoH)).status,
  ).toBe(403);
  expect(
    (await pedir("resumo?idPessoa=terceiro", undefined, undefined, produtoH))
      .status,
  ).toBe(400);
  await e.DB.prepare(
    "INSERT INTO direitos VALUES(?,'titular','caderno','teste','bonus','pro',?,?,NULL,'1')",
  )
    .bind(produtoH, inicio, fim)
    .run();
  const verificar = vi.spyOn(e.IDENTIDADE!, "fetch");
  const resumo = await pedir("resumo", undefined, undefined, produtoH);
  expect(verificar).toHaveBeenCalledOnce();
  verificar.mockRestore();
  expect(resumo.body).toMatchObject({
    sobDemanda: false,
    contratos: { itens: [] },
    identificacao: { tipoAutenticacao: "idp", idAutenticacao: "usuario" },
    direitos: { revisao: 1 },
  });
  await e.DB.batch(
    Array.from({ length: 21 }, (_, i) =>
      e.DB.prepare(
        "INSERT INTO contratos VALUES(?,'titular',?,'pro','anual',1,'pix',?,'encerrado',?,?,'manual')",
      ).bind(produtoH, "contrato-" + i, inicio, inicio, fim),
    ),
  );
  const pagina = await pedir("resumo", undefined, undefined, produtoH);
  expect(pagina.body.revisaoContratos).toBe(21);
  expect(pagina.body.contratos.itens).toHaveLength(20);
  const restante = await pedir(
    "assinaturas?cursor=" + pagina.body.contratos.proximoCursor,
    undefined,
    undefined,
    produtoH,
  );
  expect(restante.body.itens).toHaveLength(1);
  const consumidor = criarCliente({
    baseUrl: "https://gestor.example",
    produto: produtoH,
    obterToken: async () => "abc",
  });
  const rede = vi.fn((u: URL, init: RequestInit) =>
    atender(new Request(u, init), e),
  );
  vi.stubGlobal("fetch", rede);
  try {
    const a = await consumidor.consultarComprovante();
    if (a.tipo !== "sucesso" || !a.dados.prova)
      throw Error(
        "emissao " + a.tipo + " " + (a.tipo === "erro" ? a.codigo : ""),
      );
    const { prova, ...d } = a.dados;
    expect(d.identificacao.idPessoa).toBe(resumo.body.identificacao.idPessoa);
    const ctx = {
      ...d,
      conjunto: pub.conjunto,
      revogadas: [],
      expira: pub.conjunto.expira,
      revisaoDireitos: 1,
      temporaria: true,
    };
    let tempo = Date.parse(d.direitos.verificadoEm) + 4000;
    const validar = (provaAtual: string, c = ctx) =>
      verificarComprovante(provaAtual, c, "caderno", () => tempo);
    expect(await validar(prova)).toEqual(d);
    for (const x of [
      { produto: "livrame" },
      { sessao: "troca" },
      { identificacao: { ...d.identificacao, idAutenticacao: "troca" } },
      { revisaoDireitos: 2 },
      { revisaoVinculo: 5 },
      { revisaoPolitica: 3 },
      { expira: tempo },
      { conjunto: { ...pub.conjunto, chaves: [] } },
    ])
      await expect(validar(prova, { ...ctx, ...x })).rejects.toThrow();
    await expect(validar(prova.slice(0, -5) + "aaaaa")).rejects.toThrow();
    const chamada = vi.fn(async () => a),
      mem = criarRevalidador(
        chamada,
        () => ctx,
        () => tempo,
      );
    expect(await mem.decidir("caderno")).toMatchObject({
      origem: "online",
      estado: "ativo",
    });
    expect(await mem.decidir("caderno")).toMatchObject({
      origem: "memoria",
      validoAte: tempo + 26000,
    });
    expect(chamada).toHaveBeenCalledOnce();
    expect(
      await mem.entregar("caderno", async () => {
        tempo += 26000;
        return "privado";
      }),
    ).toBeUndefined();
    expect(chamada).toHaveBeenCalledTimes(2);
    await expect(validar(prova)).rejects.toThrow();
    expect((await mem.decidir("caderno")).estado).toBe(
      "Direito não confirmado",
    );
    atraso = 31;
    expect((await app()).body).toMatchObject({
      politica: { modoRevalidacao: "online" },
    });
    const online = criarRevalidador(consumidor.consultarComprovante, () => ctx);
    for (let i = 0; i < 2; i++)
      expect((await online.decidir("caderno")).estado).toBe("ativo");
    expect(rede).toHaveBeenCalledTimes(3);
    await e.DB.prepare("UPDATE direitos SET revogado=? WHERE produto=?")
      .bind(new Date().toISOString(), produtoH)
      .run();
    expect((await online.decidir("caderno")).estado).toBe("inativo");
    const falha = criarRevalidador(
      async () => {
        throw Error("rede");
      },
      () => ctx,
    );
    expect(await falha.decidir("caderno")).toEqual({
      estado: "Direito não confirmado",
    });
    const proxima = JSON.stringify({
      ...JSON.parse(arquivo),
      revisao: 3,
      dados: {
        politica: {
          ...p,
          consultaHibrida: { ...h, modoRevalidacao: "online" },
        },
      },
    });
    const novoManifesto = {
      ...manifesto,
      revisao: 3,
      ...(await medidas(proxima)),
    };
    e.HIBRIDA.atelie.origemAutorizada = async (m) =>
      m.sha256 === novoManifesto.sha256;
    const mudar = (confirmar: boolean) =>
      pedir(
        "admin/configuracao",
        { anterior: 2, arquivo: proxima, manifesto: novoManifesto, confirmar },
        undefined,
        produtoH,
      );
    expect((await mudar(false)).body.esperaSegundos).toBe(30);
    expect((await mudar(true)).status).toBe(409);
    const anterior = Date.now();
    const relogio = vi.spyOn(Date, "now").mockReturnValue(anterior + 31000);
    try {
      expect((await mudar(true)).body.aplicada).toBe(true);
    } finally {
      relogio.mockRestore();
    }
    expect(
      (await pedir("admin/painel", undefined, undefined, produtoH)).body
        .revisaoConfiguravel,
    ).toBe(3);
    const inicial = Date.now(),
      cpu = process.cpuUsage();
    const lote = await Promise.all(Array.from({ length: 8 }, app));
    expect(lote.every((x) => x.status === 200 && !x.body.prova)).toBe(true);
    const uso = process.cpuUsage(cpu);
    console.info(
      "TAH1",
      JSON.stringify({
        leituras: lote.length,
        ms: Date.now() - inicial,
        cpuProcessoMicros: uso.user + uso.system,
        bytes: Buffer.byteLength(JSON.stringify(lote[0].body)),
        bytesAtivo: Buffer.byteLength(JSON.stringify(a.dados)),
      }),
    );
  } finally {
    vi.unstubAllGlobals();
    consumidor.encerrar();
  }
}, 30000);
it("VIN1–4 documento sintético, escopo, unicidade em corrida e repetição", async () => {
  const cpf = "01234567890",
    produto = "gama";
  const id = await gerarHashHibrido(cpf, produto, "teste");
  expect(await gerarHashHibrido("012.345.678-90", produto, "teste")).toBe(id);
  expect(await gerarHashHibrido(cpf, "beta", "teste")).not.toBe(id);
  await expect(
    gerarHashHibrido("01234567891", produto, "teste"),
  ).rejects.toThrow();
  const config = politica(
    { ...p, consultaHibrida: { ...h, exigirCpf: true } },
    "teste",
  );
  const reservar = (titular: string) =>
    reservarDocumento(e, config, produto, {
      titular,
      perfil: "portal",
      papel: "titular",
      expira: Date.now() + 90000,
      forte: true,
      emissor: "teste",
      sujeito: titular,
    });
  await expect(reservar("a")).rejects.toMatchObject({ status: 403 });
  e.HIBRIDA = {
    gama: {
      limiteSegundos: 60,
      aferir: async () => ({ atrasoSegundos: 0, validoAte: 0 }),
      documento: async (produto, emissor, sujeito) => ({
        produto,
        emissor,
        sujeito,
        cpfSintetico: cpf,
        expira: Date.now() + 90000,
      }),
    },
  };
  const resultados = await Promise.allSettled(["a", "b"].map(reservar));
  expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  const registros = await e.DB.prepare(
    "SELECT * FROM documentos WHERE produto=?",
  )
    .bind(produto)
    .all<{ titular: string; identificador: string }>();
  expect(registros.results[0].identificador).toBe(id);
  expect(JSON.stringify(registros.results)).not.toContain(cpf);
  await reservar(registros.results[0].titular);
});
