/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md §13 · FT-011 · licença pendente */
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { gerarHashHibrido } from "../../src/sdk/documento";
import { par } from "../chaves";
import { CompactSign } from "jose";
import type { ContextoHibrido } from "../../src/sdk/hibrida";
/** Navegador sem provedor externo. As rotas entregam os mesmos módulos distribuídos ao consumidor. */
test("equivalência do perfil de teste e verificação ES256 independente no navegador", async ({
  page,
}) => {
  const agora = Date.now(),
    expira = agora + 60000,
    k = await par("aplicativo"),
    requisicao = crypto.randomUUID();
  const identificacao = {
    idPessoa: "pessoa",
    idAutenticacao: "sujeito",
    tipoAutenticacao: "idp" as const,
    emissor: "teste",
    projeto: "aplicativo",
  };
  const base = {
    ambiente: "teste" as const,
    produto: "atelie",
    sessao: "opaca",
    identificacao,
    revisaoVinculo: 1,
    revisaoPolitica: 1,
  };
  const ctx: ContextoHibrido = {
    ...base,
    conjunto: {
      produto: "atelie",
      ambiente: "teste",
      revisao: 1,
      chaves: [k.publica],
      expira,
      ofertas: [],
    },
    expira,
    revisaoDireitos: 1,
    temporaria: true,
    validadeSegundos: 60,
    revogadas: [],
  };
  const inicio = new Date(agora).toISOString(),
    fim = new Date(expira).toISOString();
  const dados = {
    ...base,
    versao: 1,
    requisicao,
    validadeSegundos: 60,
    politica: {
      modoRevalidacao: "temporaria",
      atrasoMaximoSegundos: 0,
      limiteRevogacaoSegundos: 60,
      exigirCpf: false,
    },
    direitos: {
      versao: 1,
      requisicao,
      produto: "atelie",
      revisao: 1,
      verificadoEm: inicio,
      validoAte: fim,
      recursos: [
        {
          recurso: "caderno",
          estado: "ativo",
          origens: [{ tipo: "bonus", inicio, fim, referencia: "teste" }],
        },
      ],
    },
  };
  const prova = await new CompactSign(
    new TextEncoder().encode(
      JSON.stringify({
        iss: "gestor:teste",
        aud: "produto:atelie",
        iat: agora / 1000,
        exp: expira / 1000,
        dados,
      }),
    ),
  )
    .setProtectedHeader({
      alg: "ES256",
      kid: "aplicativo",
      typ: "direitos+jwt",
    })
    .sign(k.privada);
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== "https://ensaio.example") return route.abort();
    if (url.pathname === "/")
      return route.fulfill({
        body: "<!doctype html><title>Ensaio</title>",
        contentType: "text/html",
      });
    if (!["/hibrida.js", "/documento.js"].includes(url.pathname))
      return route.abort();
    return route.fulfill({
      body: readFileSync("dist/sdk" + url.pathname),
      contentType: "application/javascript",
    });
  });
  await page.goto("https://ensaio.example");
  const resultado = await page.evaluate(
    async ({ ctx, prova }) => {
      const mod = (nome: string) => import("/" + nome + ".js");
      const { gerarHashHibrido } = await mod("documento"),
        { verificarComprovante } = await mod("hibrida");
      const verificado = await verificarComprovante(prova, ctx, "caderno");
      return {
        id: await gerarHashHibrido("01234567890", "atelie", "teste"),
        estado: verificado.direitos.recursos[0].estado,
      };
    },
    { ctx, prova },
  );
  expect(resultado).toEqual({
    id: await gerarHashHibrido("01234567890", "atelie", "teste"),
    estado: "ativo",
  });
});
