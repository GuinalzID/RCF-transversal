/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 / FT-008 · licença pendente */
import { test, expect } from "@playwright/test";
import { resolve } from "node:path";

/** Compila a variante integrada em memória e intercepta todo o tráfego, sem credenciais ou porta adicional. */
test("sessão de teste e apoio confirmado pelo histórico, sem segundo envio", async ({
  page,
}) => {
  const { build } = await import("vite");
  const saida = await build({
    logLevel: "silent",
    define: { "import.meta.env.VITE_INTEGRADO": JSON.stringify("sim") },
    build: {
      write: false,
      emptyOutDir: false,
      rollupOptions: { input: [resolve("src/site/portal/index.html")] },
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
            { id: "livro", nome: "Livro", origensCheckout: [destino] },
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
