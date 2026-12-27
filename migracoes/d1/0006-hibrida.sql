-- assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md §13 · FT-011 · licença pendente
-- Um banco por ambiente. Separar a reserva da versão apresentada ao aplicativo.
CREATE TABLE documentos (
 produto TEXT NOT NULL REFERENCES produtos, titular TEXT NOT NULL,
 reserva TEXT NOT NULL, identificador TEXT NOT NULL,
 PRIMARY KEY(produto,titular), UNIQUE(produto,reserva), UNIQUE(produto,identificador)
);
CREATE TABLE revisoes_vinculo (
 produto TEXT NOT NULL REFERENCES produtos, titular TEXT NOT NULL, valor INTEGER NOT NULL,
 PRIMARY KEY(produto,titular)
);
CREATE TABLE previas_hibridas (
 produto TEXT NOT NULL REFERENCES produtos, ator TEXT NOT NULL, revisao INTEGER NOT NULL,
 digest TEXT NOT NULL, expira TEXT NOT NULL, PRIMARY KEY(produto,ator)
);
CREATE TRIGGER vinculos_INSERT AFTER INSERT ON vinculos BEGIN
 INSERT INTO revisoes_vinculo VALUES(NEW.produto,NEW.titular,1)
 ON CONFLICT(produto,titular) DO UPDATE SET valor=valor+1;
END;
CREATE TRIGGER vinculos_DELETE AFTER DELETE ON vinculos BEGIN
 INSERT INTO revisoes_vinculo VALUES(OLD.produto,OLD.titular,1)
 ON CONFLICT(produto,titular) DO UPDATE SET valor=valor+1;
END;
CREATE TRIGGER vinculos_estavel BEFORE UPDATE ON vinculos BEGIN
 SELECT RAISE(ABORT,'reverificar vinculo');
END;
CREATE TRIGGER documentos_INSERT AFTER INSERT ON documentos BEGIN
 INSERT INTO revisoes_vinculo VALUES(NEW.produto,NEW.titular,1)
 ON CONFLICT(produto,titular) DO UPDATE SET valor=valor+1;
END;
CREATE TRIGGER documentos_DELETE AFTER DELETE ON documentos BEGIN
 INSERT INTO revisoes_vinculo VALUES(OLD.produto,OLD.titular,1)
 ON CONFLICT(produto,titular) DO UPDATE SET valor=valor+1;
END;
CREATE TRIGGER documentos_estavel BEFORE UPDATE ON documentos BEGIN
 SELECT RAISE(ABORT,'reverificar vinculo');
END;

-- A conferência acompanha a escrita inclusive se o vínculo mudar após a leitura.
CREATE TRIGGER confirmar_documento BEFORE INSERT ON contratos
WHEN NEW.estado='pendente'
 AND EXISTS(SELECT 1 FROM produtos WHERE produto=NEW.produto AND json_extract(configuracao,'$.consultaHibrida.exigirCpf')=1)
 AND NOT EXISTS(SELECT 1 FROM documentos WHERE produto=NEW.produto AND titular=NEW.titular)
BEGIN
 SELECT RAISE(ABORT,'vinculo-pendente');
END;
