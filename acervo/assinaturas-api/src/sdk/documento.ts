/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md §13 · FT-011 · licença pendente */
import { identificador } from "./validacao.js";
/** Perfil sintético v1. Uso restrito a ensaios de equivalência com dados fictícios. */
export async function gerarHashHibrido(
  cpf: string,
  produto: string,
  ambiente: "teste",
) {
  if (
    ambiente !== "teste" ||
    !identificador.test(produto) ||
    typeof cpf !== "string" ||
    !/^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(cpf)
  )
    throw Error("documento-invalido");
  const d = cpf.replace(/[.-]/g, "");
  if (/^(\d)\1+$/.test(d)) throw Error("documento-invalido");
  for (const n of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    if (((soma * 10) % 11) % 10 !== Number(d[n]))
      throw Error("documento-invalido");
  }
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(d),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: enc.encode(JSON.stringify(["cpf-teste-v1", ambiente, produto])),
      iterations: 100000,
    },
    key,
    256,
  );
  return (
    "teste-v1-" +
    Array.from(new Uint8Array(bits), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("")
  );
}
