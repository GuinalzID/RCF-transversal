/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md §13 · FT-011 · licença pendente */
import { flattenedVerify, importJWK, base64url } from "jose";
import { identificador, lerJson, lerTextoJson, validar } from "./validacao.js";
import type { Oferta } from "./tipos.js";
import { Catalogo11 } from "./gerado/arquivos.js";
export type Chave = {
  kty: "EC";
  crv: "P-256";
  alg: "ES256";
  use: "sig";
  kid: string;
  x: string;
  y: string;
};
export type Conjunto = {
  produto: string;
  ambiente: "teste";
  revisao: number;
  expira: number;
  ofertas: Oferta[];
  chaves: Chave[];
};
export type Referencia = {
  origem: string;
  produto: string;
  ambiente: "teste";
  raiz: Chave;
};
const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
export function garantir(ok: unknown): asserts ok {
  if (!ok) throw Error("conjunto-invalido");
}
export function basePublica(r: Referencia) {
  garantir(
    r.ambiente === "teste" &&
      identificador.test(r.produto) &&
      new URL(r.origem).origin === r.origem &&
      r.origem.startsWith("https://"),
  );
  return r.origem + "/publico/v1/teste/" + r.produto + "/";
}
export function chavePublica(k: Chave) {
  garantir(
    k &&
      Object.keys(k).length === 7 &&
      k.kty === "EC" &&
      k.crv === "P-256" &&
      k.alg === "ES256" &&
      k.use === "sig" &&
      typeof k.kid === "string" &&
      /^[a-zA-Z0-9_-]{1,64}$/.test(k.kid) &&
      [k.x, k.y].every(
        (x) => typeof x === "string" && /^[a-zA-Z0-9_-]{43}$/.test(x),
      ),
  );
  return importJWK(k, "ES256") as Promise<CryptoKey>;
}
export function cabecalho(encoded: string, tipo: string) {
  const h = lerJson(utf8.decode(base64url.decode(encoded))) as {
    kid: string;
    alg: string;
    typ: string;
  };
  garantir(
    h &&
      Object.keys(h).length === 3 &&
      h.alg === "ES256" &&
      h.typ === tipo &&
      typeof h.kid === "string",
  );
  return h.kid;
}
export async function medidas(texto: string) {
  const bytes = new TextEncoder().encode(texto);
  return {
    bytes: bytes.length,
    sha256: Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (x) => x.toString(16).padStart(2, "0"),
    ).join(""),
  };
}
/** Cache privado por origem e raiz. A troca ocorre apenas após conferir os dois arquivos. */
export function leitorPublico(
  ref: Referencia,
  obter = fetch,
  relogio = Date.now,
) {
  const r = structuredClone(ref),
    base = basePublica(r);
  let atual: Conjunto | undefined,
    assinatura = "",
    maior = 0;
  let arquivos = new Map<string, string>();
  async function buscar(caminho: string) {
    const url = base + caminho;
    const res = await obter(url, {
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      cache: "no-cache",
      signal: AbortSignal.timeout(4500),
    });
    garantir(
      !res.redirected && res.status === 200 && (!res.url || res.url === url),
    );
    return lerTextoJson(res, 1048576);
  }
  async function atualizar() {
    const j = lerJson(await buscar("manifesto.json")) as {
      protected: string;
      payload: string;
      signature: string;
    };
    garantir(
      Object.keys(j).length === 3 &&
        typeof j.payload === "string" &&
        cabecalho(j.protected, "manifesto+jws") === r.raiz.kid,
    );
    const { payload } = await flattenedVerify(j, await chavePublica(r.raiz), {
      algorithms: ["ES256"],
    });
    const m = lerJson(utf8.decode(payload)) as {
      base: string;
      versao: string;
      produto: string;
      ambiente: string;
      geradoEm: string;
      validoAte: string;
      revisao: number;
      arquivos: {
        caminho: string;
        bytes: number;
        sha256: string;
        midia: string;
        revisao: number;
        destino: string;
        versao: string;
      }[];
    };
    const expira = Date.parse(m.validoAte),
      agora = relogio();
    garantir(
      m.base === base &&
        m.versao === "1.1" &&
        m.ambiente === r.ambiente &&
        m.produto === r.produto &&
        Number.isSafeInteger(m.revisao) &&
        m.revisao > 0 &&
        m.revisao >= maior &&
        m.geradoEm.endsWith("Z") &&
        m.validoAte.endsWith("Z") &&
        Date.parse(m.geradoEm) <= agora &&
        agora < expira &&
        m.arquivos.length === 2,
    );
    garantir(m.revisao !== atual?.revisao || assinatura === j.payload);
    maior = m.revisao;
    const novos = new Map<string, string>();
    const [cat, jwks] = await Promise.all(
      ["catalogo", "chaves"].map(async (nome, i) => {
        const a = m.arquivos[i];
        garantir(
          a.caminho === "revisoes/" + m.revisao + "/" + nome + ".json" &&
            a.midia === "application/json" &&
            a.destino === base &&
            a.versao === (i ? "JWKS" : "1.1") &&
            Number.isSafeInteger(a.revisao) &&
            a.revisao > 0,
        );
        const k = a.versao + ":" + a.sha256;
        const texto = arquivos.get(k) ?? (await buscar(a.caminho)),
          medida = await medidas(texto);
        garantir(a.bytes === medida.bytes && a.sha256 === medida.sha256);
        novos.set(k, texto);
        return lerJson(texto);
      }),
    );
    const c = cat as {
      produto: string;
      ambiente: string;
      requer: string[];
      revisao: number;
      dados: { ofertas: Oferta[] };
    };
    garantir(
      Catalogo11(c) &&
        c.produto === r.produto &&
        c.ambiente === r.ambiente &&
        !c.requer.length &&
        c.revisao === m.arquivos[0].revisao &&
        c.dados.ofertas.every((o) => validar("Oferta", o)),
    );
    const { keys } = jwks as { keys: Chave[] };
    garantir(
      Array.isArray(keys) &&
        keys.length > 0 &&
        keys.length <= 16 &&
        new Set(keys.map((k) => k.kid)).size === keys.length,
    );
    for (const k of keys) {
      garantir(k.kid !== r.raiz.kid && (k.x !== r.raiz.x || k.y !== r.raiz.y));
      await chavePublica(k);
    }
    garantir(
      relogio() < expira &&
        m.revisao === maior &&
        (!atual || atual.revisao !== maior || assinatura === j.payload),
    );
    arquivos = novos;
    assinatura = j.payload;
    atual = {
      produto: r.produto,
      ambiente: r.ambiente,
      revisao: m.revisao,
      expira,
      ofertas: c.dados.ofertas,
      chaves: keys,
    };
  }
  return async (revisaoConhecida = 0) => {
    if (
      !atual ||
      !(relogio() < atual.expira) ||
      revisaoConhecida > atual.revisao
    ) {
      try {
        await atualizar();
      } catch {
        garantir(atual && relogio() < atual.expira);
      }
    }
    garantir(atual && relogio() < atual.expira);
    return structuredClone(atual);
  };
}
