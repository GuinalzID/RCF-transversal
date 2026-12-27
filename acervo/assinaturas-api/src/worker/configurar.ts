/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md §13 · FT-011 · licença pendente */
import { exige, iso } from "./ambiente";
import { lerArquivo, type Manifesto } from "./arquivos";
import type { Privado } from "./http/consultas";
import { normalizar } from "./http/comandos";
/** Importa somente a diferença POL1 na política completa do produto. */
export async function configurar(c: Privado, corpo: unknown) {
  const { s, e, produto, p, revisao, agora } = c,
    perfil = e.HIBRIDA?.[produto];
  exige(
    e.AMBIENTE === "teste" &&
      s.perfil === "admin" &&
      s.forte &&
      s.papel === "admin" &&
      perfil?.origemAutorizada,
    403,
    "permissao",
  );
  const v = corpo as {
    arquivo: string;
    manifesto: Manifesto;
    confirmar: boolean;
    anterior: number;
  };
  exige(
    v &&
      Object.keys(v).length === 4 &&
      typeof v.arquivo === "string" &&
      typeof v.confirmar === "boolean" &&
      v.manifesto?.produto === produto &&
      v.manifesto.destino === "teste" &&
      v.manifesto.caminho === "configuracao.json",
  );
  exige(
    v.anterior === revisao && v.manifesto.revisao > revisao,
    409,
    "revisao",
  );
  const { valor } = await lerArquivo(
    new TextEncoder().encode(v.arquivo),
    v.manifesto,
    perfil.origemAutorizada,
  );
  const nova = valor.dados.politica,
    h = nova?.consultaHibrida;
  exige(
    valor.tipo === "configuracao" &&
      nova &&
      h &&
      Number.isSafeInteger(perfil.limiteSegundos) &&
      h.limiteRevogacaoSegundos <= perfil.limiteSegundos,
    409,
    "politica",
  );
  const { consultaHibrida, validadeSegundos, ...base } = p;
  const { consultaHibrida: _, validadeSegundos: validade, ...outra } = nova;
  exige(normalizar(base) === normalizar(outra), 409, "escopo");
  const db = e.DB,
    hash = v.manifesto.sha256,
    ator = s.titular;
  const espera =
    consultaHibrida?.modoRevalidacao === "temporaria" ? validadeSegundos : 0;
  const previa = {
    produto,
    ambiente: e.AMBIENTE,
    anterior: revisao,
    revisao: valor.revisao,
    politica: h,
    validade,
    esperaSegundos: espera,
  };
  if (!v.confirmar) {
    await db
      .prepare("INSERT OR REPLACE INTO previas_hibridas VALUES(?,?,?,?,?)")
      .bind(produto, ator, revisao, hash, iso(agora + 600000))
      .run();
    return { ...previa, aplicada: false };
  }
  const [r] = await db.batch([
    db
      .prepare(
        "UPDATE produtos SET configuracao=?,revisao=? WHERE produto=? AND revisao=? AND ativo=1 AND EXISTS(SELECT 1 FROM previas_hibridas WHERE produto=? AND ator=? AND revisao=? AND digest=? AND expira>? AND expira<=?)",
      )
      .bind(
        JSON.stringify(nova),
        valor.revisao,
        produto,
        revisao,
        produto,
        ator,
        revisao,
        hash,
        iso(agora),
        iso(agora + 600000 - espera * 1000),
      ),
    db
      .prepare(
        "INSERT INTO auditoria(produto,ator,acao,motivo,instante) SELECT ?,?,'configuracao',?,? WHERE changes()=1",
      )
      .bind(
        produto,
        ator,
        revisao + "->" + valor.revisao + " " + hash,
        iso(agora),
      ),
  ]);
  exige(r.meta.changes === 1, 409, "previa-ou-revisao");
  return { ...previa, aplicada: true };
}
