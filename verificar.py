"""Verificação sem rede a partir dos objetos Git em um clone completo."""
import hashlib
import json
import re
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent


def git(*args):
    return subprocess.check_output(["git", "-C", str(ROOT), *args])


def check():
    manifest = json.loads(git("show", "HEAD:inventario.json"))
    source = manifest["origens"][0]
    actual = git("rev-parse", "HEAD:acervo/assinaturas-api").decode().strip()
    if actual != source["arvore"] or git("rev-parse", source["commit"]+"^{tree}").decode().strip() != actual:
        sys.exit("A árvore comercial divergiu da origem.")
    git("merge-base", "--is-ancestor", source["commit"], "HEAD")
    files = {}
    for record in git("ls-tree", "-rz", "HEAD", "--", "acervo", "evidencias").split(b"\0"):
        if record:
            header, path = record.split(b"\t", 1)
            mode, kind, oid = header.split()
            if kind != b"blob" or mode not in (b"100644", b"100755"):
                sys.exit("Modo não aceito no acervo")
            files[path.decode()] = oid.decode()
    items = manifest["arquivos"]
    if len(files) != len(items) or set(files) != {i["destino"] for i in items}:
        sys.exit("Itens ausentes, adicionais ou duplicados.")
    # A mesma FT pode existir em duas origens. A chave é composta e o estado é literal.
    frentes = json.loads((ROOT / "frentes.json").read_bytes())["frentes"]
    catalogo = {f["arquivo"]: f for f in frentes}
    esperadas = {p for p in files if re.fullmatch(r"acervo/[^/]+/\.ia\.rules/state/fronts/FT-\d+\.ia", p)}
    if set(catalogo) != esperadas or len(catalogo) != len(frentes):
        sys.exit("Frente ausente, duplicada ou sem origem.")
    chaves = set()
    for n in (1, 2):
        base = f"HEAD:.ia.rules/state/requests/RCF-{n}/"
        valor = hashlib.sha256(git("show", base + "issue.md")).hexdigest().upper()
        if valor not in git("show", base + "origem.txt").decode():
            sys.exit(f"Captura da issue {n} alterada.")
    pasta = "HEAD:.ia.rules/state/requests/RCF-2/"
    perfis = git("show", "HEAD:_RCF/espelhamento.md").decode()
    for n, comentario in enumerate((None, 8133017370, 8133133025, 8133403158, 8133435144), 1):
        nome = f"adendo-{n:02d}.md"
        texto = git("show", pasta + nome).decode()
        if nome not in perfis or (comentario and f"#issuecomment-{comentario}" not in texto):
            sys.exit(f"Adendo sem vínculo com a issue 2 ou sem referência no contrato: {nome}")
    with subprocess.Popen(["git", "-C", str(ROOT), "cat-file", "--batch"],
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE) as process:
        for item in items:
            path = item["destino"]
            oid = files[path]
            if oid != item["blob"]:
                sys.exit("Objeto divergente em " + path)
            process.stdin.write((oid + "\n").encode())
            process.stdin.flush()
            header = process.stdout.readline().decode().split()
            if header != [oid, "blob", str(item["bytes"])]:
                sys.exit("Tamanho ou tipo divergente em " + path)
            dados = process.stdout.read(item["bytes"])
            digest = hashlib.sha256(dados).hexdigest()
            if path in catalogo:
                f = catalogo[path]
                campos = dados.decode("utf-8-sig").splitlines()[0].split("|")
                meta = dict(c.split("=", 1) for c in campos[1:] if "=" in c)
                chave = (item["origem"], campos[0])
                if (chave in chaves or chave != (f["origem"], f["id"])
                        or f["blob"] != oid or f["estado"] != meta["status"]
                        or f["nome"] != meta["nome"]):
                    sys.exit("Rastreabilidade divergente em " + path)
                chaves.add(chave)
            if process.stdout.read(1) != b"\n" or digest != item["sha256"]:
                sys.exit("SHA-256 divergente em " + path)
        process.stdin.close()
        if process.wait():
            sys.exit("Falha na leitura de objetos.")
    print(f"Verificados {len(items)} arquivos, {len(chaves)} frentes, 2 capturas, 5 adendos, árvore e ancestralidade de {source['commit']}.")


if __name__ == "__main__":
    check()
