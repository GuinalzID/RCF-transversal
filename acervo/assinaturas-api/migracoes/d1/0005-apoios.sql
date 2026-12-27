-- assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-008 · licença pendente
-- Reserva sem plano e sem oferta compartilhada. O contrato guarda a referência financeira.
CREATE TABLE apoios (
 produto TEXT NOT NULL, contrato TEXT NOT NULL, aceite TEXT NOT NULL CHECK(json_valid(aceite)),
 PRIMARY KEY(produto,contrato), FOREIGN KEY(produto,contrato) REFERENCES avulsos(produto,contrato)
);
CREATE UNIQUE INDEX apoio_pendente ON contratos(produto,titular) WHERE plano IS NULL AND estado='pendente';
CREATE INDEX historico_apoios ON contratos(produto,titular,criado DESC,id) WHERE plano IS NULL;
CREATE TRIGGER aceite_imutavel BEFORE UPDATE ON apoios BEGIN
 SELECT RAISE(ABORT,'aceite-definitivo');
END;
