/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 / FT-008 · licença pendente */
import { backup, DatabaseSync } from "node:sqlite";
import {
  readFileSync,
  existsSync,
  mkdtempSync,
  mkdirSync,
  unlinkSync,
  rmdirSync,
} from "node:fs";
import { join } from "node:path";
import { it, expect } from "vitest";

/** Exercita a base SQL compatível em cópia local, sem declarar recuperação de D1 remoto. */
it("restaura aceite e fila, protege histórico e mantém consulta indexada após 0006", async () => {
  mkdirSync("dist", { recursive: true });
  const pasta = mkdtempSync("dist/restauracao-"),
    arquivo = join(pasta, "teste.sqlite");
  const db = new DatabaseSync(":memory:");
  const migrar = (id: string) =>
    db.exec(readFileSync("migracoes/d1/" + id + ".sql", "utf8"));
  try {
    for (const id of [
      "0001-gestor",
      "0002-controle",
      "0003-avulsos",
      "0004-rodadas",
    ])
      migrar(id);
    db.exec(`INSERT INTO produtos VALUES('livro',1,'{}',1);
 INSERT INTO ofertas VALUES('livro','plano','oferta',1,'{}','2026',NULL);
 INSERT INTO contratos VALUES('livro','a','origem','plano','oferta',1,'pix','2026','ativo','2026','2027','manual');`);
    migrar("0005-apoios");
    migrar("0006-hibrida");
    db.exec(`INSERT INTO contratos VALUES('livro','a','pendencia',NULL,NULL,1,'pix','2026','pendente',NULL,NULL,'nenhuma');
 INSERT INTO avulsos VALUES('livro','pendencia','teste','mercadopago','123','UTC',NULL,NULL,'2026',0);
 INSERT INTO apoios VALUES('livro','pendencia','{"versao":1}');`);
    expect(() => db.exec("UPDATE apoios SET aceite='{}'")).toThrow(
      /aceite-definitivo/,
    );
    db.exec("INSERT INTO documentos VALUES('livro','a','reserva','sintetico')");
    expect(() =>
      db.exec("INSERT INTO documentos VALUES('livro','a','outra','outro')"),
    ).toThrow();
    await backup(db, arquivo);
    db.exec("UPDATE avulsos SET falhas=6");
    const copia = new DatabaseSync(arquivo, { readOnly: true });
    try {
      expect(
        copia.prepare("PRAGMA integrity_check").get()?.integrity_check,
      ).toBe("ok");
      expect(copia.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
      expect(
        copia.prepare("SELECT count(*) AS n FROM contratos").get()?.n,
      ).toBe(2);
      expect(
        copia
          .prepare(
            "SELECT aceite,falhas FROM apoios JOIN avulsos USING(produto,contrato)",
          )
          .get(),
      ).toMatchObject({ aceite: '{"versao":1}', falhas: 0 });
      expect(
        copia
          .prepare(
            "SELECT valor FROM revisoes_vinculo WHERE produto='livro' AND titular='a'",
          )
          .get()?.valor,
      ).toBe(1);
      const plano = copia
        .prepare(
          "EXPLAIN QUERY PLAN SELECT id FROM contratos WHERE produto=? AND titular=? AND plano IS NULL ORDER BY criado DESC,id LIMIT 20",
        )
        .all("livro", "a");
      expect(JSON.stringify(plano)).toContain("historico_apoios");
    } finally {
      copia.close();
    }
  } finally {
    db.close();
    if (existsSync(arquivo)) unlinkSync(arquivo);
    rmdirSync(pasta);
  }
});
