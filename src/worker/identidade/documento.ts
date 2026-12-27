/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md §13 · FT-011 · licença pendente */
import { gerarHashHibrido } from "../../sdk/documento";
import { exige, digest, type Ambiente, type Politica } from "../ambiente";
import type { Sessao } from "./sessao";
/** O serviço privado fornece a prova da associação. Nunca recebe documento do pedido HTTP. */
export type FonteDocumento = (
  produto: string,
  emissor: string,
  sujeito: string,
) => Promise<
  | {
      produto: string;
      emissor: string;
      sujeito: string;
      cpfSintetico: string;
      expira: number;
    }
  | undefined
>;
export async function reservarDocumento(
  e: Ambiente,
  p: Politica,
  produto: string,
  s: Sessao,
) {
  if (!p.consultaHibrida?.exigirCpf) return;
  exige(
    e.AMBIENTE === "teste" && s.sujeito && s.perfil !== "admin",
    403,
    "vinculo-pendente",
  );
  const db = e.DB;
  if (
    await db
      .prepare("SELECT 1 FROM documentos WHERE produto=? AND titular=?")
      .bind(produto, s.titular)
      .first()
  )
    return;
  const x = await e.HIBRIDA?.[produto]?.documento?.(
    produto,
    s.emissor,
    s.sujeito,
  );
  exige(
    x &&
      x.produto === produto &&
      x.emissor === s.emissor &&
      x.sujeito === s.sujeito &&
      Number.isSafeInteger(x.expira) &&
      x.expira > Date.now(),
    403,
    "vinculo-pendente",
  );
  const id = await gerarHashHibrido(x.cpfSintetico, produto, e.AMBIENTE);
  // A reserva permanece no cálculo v1 mesmo se a representação de saída evoluir.
  const reserva = await digest("reserva:" + id);
  exige(
    x.expira > Date.now() && s.expira > Date.now(),
    403,
    "vinculo-pendente",
  );
  const [, r] = await db.batch([
    db
      .prepare("INSERT OR IGNORE INTO documentos VALUES(?,?,?,?)")
      .bind(produto, s.titular, reserva, id),
    db
      .prepare(
        "SELECT 1 FROM documentos WHERE produto=? AND titular=? AND reserva=? AND identificador=?",
      )
      .bind(produto, s.titular, reserva, id),
  ]);
  exige(r.results.length === 1, 409, "vinculo-pendente");
}
