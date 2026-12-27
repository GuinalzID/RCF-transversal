/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md §13 · FT-011 · licença pendente */
import { useState } from "preact/hooks";
import { privado, type SessaoWeb } from "../ui/sessao";
import type { Modelos } from "../sdk/tipos";
type Dados = {
  produto: string;
  ambiente: string;
  anterior: number;
  revisao: number;
  politica: Modelos["PoliticaHibrida"];
  validade: number;
  esperaSegundos: number;
  aplicada: boolean;
};
/** A etiqueta do arquivo é informativa. O Worker valida origem, conteúdo, revisão e permissão. */
export function Configurar({
  s,
  produto,
  revisao,
  atualizar,
  ocupado,
  executar,
}: {
  s: SessaoWeb;
  produto: string;
  revisao: number;
  atualizar: () => Promise<void>;
  ocupado: boolean;
  executar: (fn: () => Promise<void>) => Promise<void>;
}) {
  const [arquivo, selecionar] = useState<File>(),
    [manifesto, escolher] = useState<File>(),
    [previa, mostrar] = useState<Dados>();
  async function enviar(confirmar: boolean) {
    if (!arquivo || !manifesto || arquivo.size + manifesto.size > 16384)
      throw Error("Selecione os dois arquivos de até 16 KiB no total.");
    const ler = async (f: File) =>
      new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        await f.arrayBuffer(),
      );
    const { lerJson } = await import("../sdk/validacao");
    const dados = {
      anterior: revisao,
      confirmar,
      arquivo: await ler(arquivo),
      manifesto: lerJson(await ler(manifesto)),
    };
    if (new TextEncoder().encode(JSON.stringify(dados)).length > 16384)
      throw Error("A solicitação excede 16 KiB.");
    const r = await privado<Dados>(s, produto, "admin", "configuracao", dados);
    if (
      r.aplicada !== confirmar ||
      r.produto !== produto ||
      r.ambiente !== "teste" ||
      r.anterior !== revisao
    )
      throw Error("Atualize a configuração do produto.");
    if (confirmar) {
      mostrar(undefined);
      await atualizar();
    } else mostrar(r);
  }
  return (
    <details>
      <summary>Revalidação do acesso · revisão {revisao}</summary>
      <p>
        Use somente os arquivos de teste aprovados para {produto}. A prévia
        suspende novas provas temporárias por até dez minutos.
      </p>
      <label>
        Configuração privada
        <input
          type="file"
          accept=".json"
          disabled={ocupado}
          onChange={(e) => {
            mostrar(undefined);
            selecionar(e.currentTarget.files?.[0]);
          }}
        />
      </label>
      <label>
        Manifesto de origem
        <input
          type="file"
          accept=".json"
          disabled={ocupado}
          onChange={(e) => {
            mostrar(undefined);
            escolher(e.currentTarget.files?.[0]);
          }}
        />
      </label>
      <button
        disabled={ocupado || !arquivo || !manifesto}
        onClick={() => void executar(() => enviar(false))}
      >
        Conferir arquivos
      </button>
      {previa && (
        <div role="status">
          <p>
            {produto} em teste · da revisão {revisao} para {previa.revisao}. CPF{" "}
            {previa.politica.exigirCpf ? "obrigatório" : "dispensado"}.
            Revalidação{" "}
            {previa.politica.modoRevalidacao === "online"
              ? "a cada operação"
              : "temporária"}
            . Validade de {previa.validade} s e atraso máximo de{" "}
            {previa.politica.atrasoMaximoSegundos} s. Limite total de{" "}
            {previa.politica.limiteRevogacaoSegundos} s.
          </p>
          {previa.esperaSegundos > 0 && (
            <p>
              Aguarde {previa.esperaSegundos} segundos desde a prévia para
              expirar as provas anteriores.
            </p>
          )}
          <button
            disabled={ocupado}
            onClick={() => void executar(() => enviar(true))}
          >
            Confirmar revisão {previa.revisao} em teste
          </button>
        </div>
      )}
    </details>
  );
}
