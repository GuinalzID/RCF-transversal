"""Verificação sem rede a partir dos objetos Git em um clone completo."""
import hashlib
import json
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
            digest = hashlib.sha256(process.stdout.read(item["bytes"])).hexdigest()
            if process.stdout.read(1) != b"\n" or digest != item["sha256"]:
                sys.exit("SHA-256 divergente em " + path)
        process.stdin.close()
        if process.wait():
            sys.exit("Falha na leitura de objetos.")
    print(f"Verificados {len(items)} arquivos, árvore e ancestralidade de {source['commit']}.")


if __name__ == "__main__":
    check()
