/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md §13 · FT-011 · licença pendente */
import type { Chave } from "../src/sdk/publico";
export async function par(kid: string) {
  const { privateKey, publicKey } = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign", "verify"],
  );
  const { x, y } = await crypto.subtle.exportKey("jwk", publicKey);
  const publica: Chave = {
    kid,
    x: x!,
    y: y!,
    kty: "EC",
    crv: "P-256",
    alg: "ES256",
    use: "sig",
  };
  return { privada: privateKey, publica };
}
