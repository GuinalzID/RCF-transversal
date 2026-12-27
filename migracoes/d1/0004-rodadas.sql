-- assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente
-- E3. Rotacionar produtos sem avançar a janela de dados em caso de erro.
CREATE TABLE rodadas (
  produto TEXT PRIMARY KEY REFERENCES produtos,
  tentativa TEXT NOT NULL
);
CREATE INDEX avulsos_revisao ON avulsos(produto,ambiente,provedor,conta,proxima)
  WHERE falhas>=6 OR proxima='9999-12-31T00:00:00.000Z';
CREATE INDEX avulsos_pendentes ON avulsos(produto,ambiente,provedor,conta,proxima,contrato)
  WHERE falhas<6;
