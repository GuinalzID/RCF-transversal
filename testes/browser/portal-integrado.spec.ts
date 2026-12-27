/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 / FT-008 · licença pendente */
import { test, expect } from "@playwright/test";
import { resolve } from "node:path";

/** Compila a variante integrada em memória e intercepta todo o tráfego, sem credenciais ou porta adicional. */
async function compilar(area: "portal" | "admin") {
  const { build } = await import("vite");
  const saida = await build({
    logLevel: "silent",
    define: { "import.meta.env.VITE_INTEGRADO": JSON.stringify("sim") },
    build: {
      write: false,
      emptyOutDir: false,
      rollupOptions: { input: [resolve("src/site/" + area + "/index.html")] },
    },
  });
  const arquivos = new Map<string, string | Buffer>();
  for (const lote of [saida].flat()) {
    if (!("output" in lote)) throw Error("Prévia sem saída estática");
    for (const arq of lote.output)
      arquivos.set(
        "/" + arq.fileName,
        arq.type === "chunk" ? arq.code : Buffer.from(arq.source),
      );
  }
  return arquivos;
}
test("sessão de teste e apoio confirmado pelo histórico, sem segundo envio", async ({
  page,
}) => {
  const arquivos = await compilar("portal");
  const origem = "https://portal.example",
    destino = "https://checkout.example",
    referencia = crypto.randomUUID();
  const canal = {
    aceite: "b".repeat(64),
    responsavel: "Ensaio",
    politica: {
      versaoPolitica: 2,
      moeda: "BRL",
      gratuito: "Leitura",
      uso: "Arquivo",
      finalidade: "Acervo",
      contestacao: "Suporte",
      devolucao: "Solicitar",
      meios: [{ meio: "pix", minimo: 100, maximo: 5000 }],
      faixas: [{ piso: 100, periodo: "mensal", recurso: "caderno" }],
    },
  };
  let resumos = 0;
  const envios: unknown[] = [];
  let aprovado = false;
  const agora = new Date().toISOString(),
    fim = new Date(Date.now() + 240000).toISOString();
  await page.route("**/*", async (r) => {
    const req = r.request(),
      u = new URL(req.url()),
      path = u.pathname;
    if (u.origin !== origem) return r.abort();
    const body = arquivos.get(
      path === "/portal/" ? "/portal/index.html" : path,
    );
    if (body)
      return r.fulfill({
        body,
        contentType: path.endsWith(".js")
          ? "application/javascript"
          : path.endsWith(".css")
            ? "text/css"
            : "text/html",
      });
    const headers = { "Cache-Control": "no-store" };
    if (path === "/sessao/portal")
      return r.fulfill({
        headers,
        json: {
          ambiente: "teste",
          token: "sintetico",
          expira: Date.parse(fim),
          produtos: [
            {
              id: "livro",
              nome: "Livro",
              hibrida: true,
              origensCheckout: [destino],
            },
          ],
        },
      });
    if (
      !path.startsWith("/v1/produtos/livro/") ||
      req.headers().authorization !== "Bearer sintetico"
    )
      return r.abort();
    const responder = (obj: object, status = 200) =>
      r.fulfill({
        headers,
        status,
        json: {
          versao: 1,
          produto: "livro",
          requisicao: req.headers()["x-request-id"],
          ...obj,
        },
      });
    if (path.endsWith("/planos")) return responder({ ofertas: [] });
    if (path.endsWith("/resumo")) {
      resumos++;
      const base = {
        versao: 1,
        produto: "livro",
        requisicao: req.headers()["x-request-id"],
      };
      return responder({
        ambiente: "teste",
        identificacao: {
          idPessoa: "opaco",
          idAutenticacao: "usuario",
          tipoAutenticacao: "idp",
          emissor: "teste",
          projeto: "portal",
        },
        revisaoPolitica: 1,
        revisaoVinculo: 1,
        revisaoContratos: 0,
        sobDemanda: false,
        contratos: { ...base, itens: [] },
        direitos: {
          ...base,
          revisao: 1,
          verificadoEm: agora,
          validoAte: fim,
          recursos: [],
        },
      });
    }
    if (path.endsWith("/direitos"))
      return responder({
        revisao: 1,
        verificadoEm: agora,
        validoAte: fim,
        recursos: [],
      });
    if (path.endsWith("/assinaturas")) return responder({ itens: [] });
    if (!path.endsWith("/apoios")) return r.abort();
    if (req.method() === "POST") {
      envios.push(req.postDataJSON());
      return responder(
        {
          contratacao: referencia,
          checkout: destino + "/teste",
          expiraEm: fim,
        },
        201,
      );
    }
    return responder({
      canal,
      itens: envios.length
        ? [
            {
              referencia,
              criado: agora,
              versaoPolitica: 2,
              moeda: "BRL",
              valorMenor: 1234,
              meio: "pix",
              escolha: "receber",
              faixa: canal.politica.faixas[0],
              pagamento: aprovado ? "confirmado" : "pendente",
              efeito: aprovado ? "concedido" : "pendente",
              ...(aprovado ? { inicio: agora, fim } : {}),
            },
          ]
        : [],
    });
  });
  await page.goto(origem + "/portal/");
  const botao = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await botao("Consultar produto").click();
  await botao("Apoio voluntário").click();
  await page.getByLabel("Valor em reais").fill("12,34");
  await page.getByLabel("Receber o benefício da faixa").check();
  await botao("Revisar contribuição").click();
  await botao("Confirmar e continuar").click();
  const link = page.getByRole("link", { name: "Abrir pagamento de teste" });
  await expect(link).toHaveAttribute("href", destino + "/teste");
  await botao("Atualizar apoios").click();
  await expect(page.getByText(/Pagamento pendente/)).toBeVisible();
  await expect(link).toBeVisible();
  aprovado = true;
  await botao("Atualizar apoios").click();
  await expect(
    page.getByText(/Pagamento confirmado.*Benefício concedido/),
  ).toBeVisible();
  await expect(link).toHaveCount(0);
  expect(resumos).toBeGreaterThan(0);
  expect(envios).toEqual([
    {
      aceite: canal.aceite,
      versaoPolitica: 2,
      moeda: "BRL",
      valorMenor: 1234,
      meio: "pix",
      escolha: "receber",
      piso: 100,
      confirmar: true,
    },
  ]);
});

test("administração de teste exige prévia antes de confirmar a revisão", async ({
  page,
}) => {
  const arquivos = await compilar("admin"),
    origem = "https://admin.example",
    produto = "livro";
  let revisao = 1;
  const chamadas: boolean[] = [];
  await page.route("**/*", async (r) => {
    const req = r.request(),
      url = new URL(req.url()),
      path = url.pathname;
    if (url.origin !== origem) return r.abort();
    const body = arquivos.get(path === "/admin/" ? "/admin/index.html" : path);
    if (body)
      return r.fulfill({
        body,
        contentType: path.endsWith(".js")
          ? "application/javascript"
          : path.endsWith(".css")
            ? "text/css"
            : "text/html",
      });
    const headers = { "Cache-Control": "no-store" };
    if (path === "/sessao/admin")
      return r.fulfill({
        headers,
        json: {
          ambiente: "teste",
          token: "ficticio",
          expira: Date.now() + 90000,
          produtos: [{ id: produto, nome: "Livro", origensCheckout: [] }],
        },
      });
    if (req.headers().authorization !== "Bearer ficticio") return r.abort();
    if (path.endsWith("/admin/painel"))
      return r.fulfill({
        headers,
        json: {
          produto,
          ambiente: "teste",
          papel: "admin",
          ofertas: [],
          auditoria: [],
          divergencias: [],
          antes: null,
          leituras: 0,
          revisaoConfiguravel: revisao,
        },
      });
    if (!path.endsWith("/admin/configuracao")) return r.abort();
    const { confirmar, anterior } = req.postDataJSON();
    chamadas.push(confirmar);
    if (confirmar) revisao = 2;
    return r.fulfill({
      headers,
      json: {
        produto,
        ambiente: "teste",
        anterior,
        revisao: 2,
        aplicada: confirmar,
        validade: 30,
        esperaSegundos: 0,
        politica: {
          exigirCpf: false,
          modoRevalidacao: "online",
          atrasoMaximoSegundos: 30,
          limiteRevogacaoSegundos: 60,
        },
      },
    });
  });
  await page.goto(origem + "/admin/");
  await page.getByText("Revalidação do acesso · revisão 1").click();
  const arquivo = {
    name: "teste.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  };
  await page.getByLabel("Configuração privada").setInputFiles(arquivo);
  await page.getByLabel("Manifesto de origem").setInputFiles(arquivo);
  await page.getByRole("button", { name: "Conferir arquivos" }).click();
  await expect(page.getByText(/CPF dispensado/)).toBeVisible();
  expect(chamadas).toEqual([false]);
  await page
    .getByRole("button", { name: "Confirmar revisão 2 em teste" })
    .click();
  await expect(
    page.getByText("Revalidação do acesso · revisão 2"),
  ).toBeVisible();
  expect(chamadas).toEqual([false, true]);
});
