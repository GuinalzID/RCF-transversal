/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente */
import { generateKeyPair, SignJWT } from "jose";
import { expect, it, vi } from "vitest";
import { autenticar, type Perfil } from "../src/worker/identidade/sessao";
import type { Ambiente, Politica } from "../src/worker/ambiente";

// Isolar somente a origem das chaves. Nunca escrever tokens ou chaves em disco.
vi.mock("jose", async (importar) => ({
  ...(await importar<typeof import("jose")>()),
  createRemoteJWKSet: () => async () => par.publicKey,
}));
const par = await generateKeyPair("RS256");
const politica = {
  projeto: "app-teste",
  portal: "portal-teste",
  admin: "admin-teste",
} as Politica;
const perfis: Perfil[] = ["aplicativo", "portal", "admin"];
it.each(perfis)(
  "valida emissão, audiência, expiração e revogação do perfil %s",
  async (perfil) => {
    const projeto =
      perfil === "aplicativo" ? politica.projeto : politica[perfil];
    const emissor = "https://securetoken.google.com/" + projeto;
    const agora = Math.floor(Date.now() / 1000);
    const emitir = (aud: string, exp = agora + 60) =>
      new SignJWT({ auth_time: agora })
        .setProtectedHeader({ alg: "RS256", kid: "teste" })
        .setIssuer(emissor)
        .setAudience(aud)
        .setSubject("usuario")
        .setIssuedAt(agora)
        .setExpirationTime(exp)
        .sign(par.privateKey);
    const dados = {
      valido: true,
      ambiente: "teste",
      projeto,
      emissor,
      sub: "usuario",
      forte: true,
      expira: (agora + 900) * 1000,
      verificado: Date.now(),
    };
    const verificar = vi.fn(async () => Response.json(dados));
    const registro = {
      titular: "interno",
      papel: perfil === "admin" ? "admin" : "titular",
    };
    const ambiente = {
      AMBIENTE: "teste",
      IDENTIDADE: { fetch: verificar },
      DB: {
        prepare: () => ({ bind: () => ({ first: async () => registro }) }),
      },
    } as unknown as Ambiente;
    const usar = (token: string) =>
      autenticar(ambiente, politica, "alfa", "Bearer " + token, perfil);
    await expect(usar(await emitir("outro"))).rejects.toMatchObject({
      status: 401,
    });
    await expect(usar(await emitir(projeto, agora - 1))).rejects.toMatchObject({
      status: 401,
    });
    expect(verificar).not.toHaveBeenCalled();
    const credencial = await emitir(projeto);
    expect((await usar(credencial)).expira).toBe((agora + 60) * 1000);
    dados.verificado = Date.now() - 300000;
    await expect(usar(credencial)).rejects.toMatchObject({ status: 503 });
    dados.verificado = Date.now();
    dados.valido = false;
    await expect(usar(credencial)).rejects.toMatchObject({ status: 401 });
  },
);

/** I1–I3. A fonte sintética só substitui cofre, estado de revogação e chaves externas. */
it("isola a sessão HTTPS, limita a validade, verifica posse e encerra o cookie", async () => {
  const { identidadeTeste, sessaoTeste } =
    await import("../src/worker/identidade/teste");
  const origem = "https://portal.example",
    agora = Math.floor(Date.now() / 1000);
  const emitir = (projeto: string) =>
    new SignJWT({ auth_time: agora })
      .setSubject("teste")
      .setAudience(projeto)
      .setIssuer("https://securetoken.google.com/" + projeto)
      .setIssuedAt(agora)
      .setExpirationTime(agora + 600)
      .setProtectedHeader({ kid: "efemera", alg: "RS256" })
      .sign(par.privateKey);
  const token = await emitir(politica.portal);
  const status = {
    ativo: true,
    verificado: Date.now(),
    validoDesde: 0,
    forte: true,
  };
  const identidade = identidadeTeste({
    projetos: {
      alfa: {
        portal: politica.portal,
        admin: politica.admin,
        aplicativo: politica.projeto,
      },
    },
    consultar: async (projeto, sub) => ({ projeto, sub, ...status }),
    consumir: async (produto, projeto, desafio, prova) => ({
      produto,
      desafio: prova === "correta" ? desafio : "outra",
      token: await emitir(projeto),
    }),
  });
  const cfg = {
    ...politica,
    homologado: true,
    origens: [origem],
    ambiente: "teste",
    responsavel: "ensaio",
    provedor: "local",
    conta: "teste",
    pais: "BR",
    canal: "web",
    fuso: "UTC",
    tarifas: {},
    validadeSegundos: 60,
    recursos: ["caderno"],
    checkout: "https://checkout.example",
  };
  const e = {
    AMBIENTE: "teste",
    ORIGENS: origem,
    IDENTIDADE: identidade,
    LIMITE: { limit: async () => ({ success: true }) },
    DB: {
      prepare: (s: string) => ({
        bind: () => ({
          first: async () =>
            s.includes("configuracao")
              ? JSON.stringify(cfg)
              : { titular: "local", papel: "titular" },
        }),
      }),
    },
  } as unknown as Ambiente;
  const encerrar = vi.fn(async () => {});
  const cofre = {
    origem,
    area: "portal" as const,
    resolver: vi.fn(async () => ({
      area: "portal",
      token,
      expira: Date.now() + 600000,
      produtos: [{ id: "alfa", nome: "Caderno" }],
    })),
    encerrar,
  };
  const cookie = "__Host-portal=" + "t".repeat(40);
  const obter = (
    rota = "sessao/portal",
    site = "same-origin",
    cookieAtual = cookie,
  ) =>
    sessaoTeste(
      new Request(origem + "/" + rota, {
        method: rota.startsWith("sair") ? "POST" : "GET",
        headers: {
          Origin: origem,
          Cookie: cookieAtual,
          "Sec-Fetch-Site": site,
        },
      }),
      e,
      cofre,
    );
  expect((await obter("sessao/admin")).status).toBe(403);
  expect((await obter(undefined, "cross-site")).status).toBe(403);
  expect(
    (await obter(undefined, undefined, cookie + "; " + cookie)).status,
  ).toBe(401);
  expect(cofre.resolver).not.toHaveBeenCalled();
  const resposta = await obter();
  expect(resposta.headers.get("Cache-Control")).toBe("no-store");
  expect(await resposta.json()).toMatchObject({
    expira: status.verificado + 300000,
    produtos: [{ id: "alfa", origensCheckout: [cfg.checkout] }],
  });
  const posse = (prova: string) =>
    identidade.fetch(
      new Request("https://interno/posse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          produto: "alfa",
          projeto: politica.projeto,
          ambiente: "teste",
          desafio: crypto.randomUUID(),
          prova,
        }),
      }),
    );
  expect((await posse("errada")).status).toBe(403);
  expect(await (await posse("correta")).json()).toMatchObject({
    valido: true,
    forte: true,
    sub: "teste",
  });
  status.verificado = Date.now();
  status.validoDesde = agora * 1000 + 1;
  expect((await obter()).status).toBe(401);
  status.verificado = Date.now() - 300001;
  expect((await obter()).status).toBe(503);
  expect((await obter("sair/portal")).headers.get("Set-Cookie")).toContain(
    "Max-Age=0",
  );
  expect(encerrar).toHaveBeenCalledOnce();
  e.AMBIENTE = "producao";
  expect((await obter()).status).toBe(403);
});
