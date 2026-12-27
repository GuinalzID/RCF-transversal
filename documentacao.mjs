/* https://github.com/GuinalzID/RCF-transversal · FT-002/004 · licença pendente */
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const arquivos = [
  "README.md",
  "RCF.md",
  "PRESERVACAO.md",
  "ADOCAO.md",
  ...readdirSync("_RCF")
    .filter((x) => x.endsWith(".md"))
    .map((x) => "_RCF/" + x),
  ...process.argv.slice(2),
];
const browser = await chromium.launch();
let links = 0,
  diagramas = 0;
try {
  const page = await browser.newPage();
  await page.route("**/*", (r) => r.abort());
  await page.addScriptTag({ path: "node_modules/mermaid/dist/mermaid.min.js" });
  await page.evaluate(() =>
    mermaid.initialize({ startOnLoad: false, securityLevel: "strict" }),
  );
  for (const arquivo of arquivos) {
    const doc = readFileSync(arquivo, "utf8");
    for (const [, link] of doc.matchAll(/\]\(([^)]+)\)/g)) {
      if (link.startsWith("https://")) {
        new URL(link);
        continue;
      }
      const alvo = resolve(
        dirname(arquivo),
        decodeURIComponent(link.split("#")[0]),
      );
      assert.ok(existsSync(alvo), arquivo + " aponta para " + link);
      links++;
    }
    for (const [, source] of doc.matchAll(
      /\x60{3}mermaid\r?\n([\s\S]+?)\x60{3}/g,
    )) {
      const dimensoes = await page.evaluate(
        async ({ id, source }) => {
          const r = await mermaid.render(id, source);
          document.body.innerHTML = r.svg;
          const box = document.querySelector("svg").getBBox();
          return [box.width, box.height];
        },
        { id: "diagrama" + ++diagramas, source },
      );
      assert.ok(
        dimensoes.every((v) => v > 0),
        arquivo,
      );
    }
  }
  assert.ok(diagramas >= 5);
  console.log({ links, diagramas });
} finally {
  await browser.close();
}
