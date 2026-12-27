/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md §13 · FT-011 · licença pendente */
import { DatabaseSync } from "node:sqlite";
import { build } from "esbuild";
import { readFileSync, mkdirSync, writeFileSync, renameSync } from "node:fs";
import { performance } from "node:perf_hooks";
// Executar explicitamente após o build local. Chaves descartáveis, somente dados da amostra.
const destino = "dist/worker/publicar.mjs";
await build({
  entryPoints: ["src/worker/publicar.ts"],
  bundle: true,
  platform: "browser",
  format: "esm",
  target: "es2022",
  minify: true,
  outfile: destino,
});
const { publicar } = await import("../" + destino);
const { leitorPublico } = await import("../dist/sdk/publico.js");
const banco = new DatabaseSync(":memory:");
for (const f of ["migracoes/d1/0001-gestor.sql", "testes/fixtures/publico.sql"])
  banco.exec(readFileSync(f, "utf8"));
let consultas = 0,
  linhas = 0;
const DB = {
  prepare: (sql) => ({
    bind:
      (...args) =>
      () => {
        consultas++;
        const results = banco.prepare(sql).all(...args);
        linhas += results.length;
        return { results };
      },
  }),
  batch: (q) => q.map((f) => f()),
};
async function par(kid) {
  const { privateKey, publicKey } = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign", "verify"],
  );
  const { kty, crv, x, y } = await crypto.subtle.exportKey("jwk", publicKey);
  return { privateKey, pub: { kty, crv, x, y, kid, alg: "ES256", use: "sig" } };
}
const raiz = await par("raiz"),
  prova = await par("prova");
const r = {
  raiz: raiz.pub,
  produto: "amostra",
  ambiente: "teste",
  origem: "https://gestor.example",
};
const agora = Date.now(),
  tempo = performance.now(),
  cpu = process.cpuUsage();
const { textos } = await publicar({ DB, AMBIENTE: "teste" }, r, {
  raiz: raiz.privateKey,
  chaves: [prova.pub],
  revisao: agora,
  agora,
  expira: agora + 3600000,
});
banco.close();
const custo = process.cpuUsage(cpu),
  ms = performance.now() - tempo;
const base = "dist/web/publico/v1/teste/amostra/";
mkdirSync(base + "revisoes", { recursive: true });
mkdirSync(base + "revisoes/" + agora);
let bytes = 0;
for (const [nome, conteudo] of textos) {
  bytes += Buffer.byteLength(conteudo);
  const alvo = base + nome;
  if (nome === "manifesto.json") {
    writeFileSync(alvo + ".tmp", conteudo, { flag: "wx" });
    renameSync(alvo + ".tmp", alvo);
  } else writeFileSync(alvo, conteudo, { flag: "wx" });
}
writeFileSync("dist/raiz-teste.json", JSON.stringify(r));
let estaticas = 0;
const ler = leitorPublico(r, async (url, op) => {
  if (op.credentials !== "omit" || op.headers) throw Error("credencial");
  estaticas++;
  return new Response(readFileSync("dist/web" + new URL(url).pathname), {
    headers: { "Content-Type": "application/json" },
  });
});
if (
  (await ler()).ofertas.length !== 1 ||
  (await ler()).revisao !== agora ||
  estaticas !== 3
)
  throw Error("leitura");
console.log(
  JSON.stringify({
    base,
    bytes,
    consultas,
    linhas,
    ms,
    cpuMicros: custo.user + custo.system,
    estaticas,
    worker: 0,
    d1Entrega: 0,
  }),
);
