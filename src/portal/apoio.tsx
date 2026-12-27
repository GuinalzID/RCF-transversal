/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 / FT-008 · licença pendente */
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { Cliente, Modelos } from "../sdk";
import { centavos, faixaPara, compativel } from "../dominio/apoio";
import { css, data, dinheiro, Mensagem } from "../ui/componentes";
import estilo from "./apoio.module.scss";

/** A prévia não acessa o Worker nem abre checkout. */
const exemplo: NonNullable<Modelos["Apoios"]["canal"]> = {
  responsavel: "Oficina de teste",
  aceite: "0".repeat(64),
  politica: {
    versaoPolitica: 1,
    moeda: "BRL",
    gratuito: "Até 3 leituras por dia.",
    finalidade: "Manter o acervo aberto.",
    uso: "Leituras ilimitadas no acervo durante o período escolhido.",
    devolucao: "Peça a devolução pelo atendimento.",
    contestacao: "Para contestar, informe o protocolo ao atendimento.",
    meios: [
      { meio: "pix", minimo: 1, maximo: 50000 },
      { meio: "cartao", minimo: 100, maximo: 50000 },
    ],
    faixas: [
      { piso: 100, periodo: "mensal", recurso: "acervo" },
      { piso: 1500, periodo: "anual", recurso: "acervo" },
    ],
  },
};
const reais = (n: number) => dinheiro(n, 2, "BRL");
const prazo = (f: Modelos["FaixaApoio"]) =>
  f.recurso + " por " + (f.periodo === "mensal" ? "1 mês" : "1 ano");
const efeitos = {
  pendente: "Aguardando verificação",
  concedido: "Benefício concedido",
  dispensado: "Sem alteração no acesso",
  revertido: "Apoio estornado",
  revisao: "Em revisão pelo atendimento",
};

/** Fluxo optativo na prévia ou no portal autenticado de teste. Toda edição invalida a revisão. */
export function Apoio({
  cliente,
  voltar,
}: {
  cliente?: Cliente;
  voltar: () => void;
}) {
  const [canal, exibir] = useState<Modelos["Apoios"]["canal"]>(
    cliente ? undefined : exemplo,
  );
  const [itens, historico] = useState<Modelos["ReciboApoio"][]>([]);
  const [prova, simularProva] = useState(false);
  const [texto, editar] = useState(""),
    [opcao, escolher] = useState<Modelos["Apoiar"]["escolha"]>();
  const [meio, selecionar] = useState<Modelos["Apoiar"]["meio"]>();
  const [revista, revisar] = useState(false),
    [ocupado, aguardar] = useState(!!cliente),
    [erro, falhar] = useState("");
  const [envio, enviado] = useState<{
    referencia: string;
    beneficio: string;
    url?: string;
    expira?: string;
  }>();
  const trava = useRef(false),
    foco = useRef<HTMLHeadingElement>(null);
  const p = canal?.politica,
    m = p?.meios.find((x) => x.meio === meio) ?? p?.meios[0];
  const valor = centavos(texto),
    faixa = p && opcao === "receber" ? faixaPara(p, valor) : undefined;
  const escolha: Modelos["Apoiar"] | undefined =
    canal && p && m && opcao
      ? {
          moeda: p.moeda,
          versaoPolitica: p.versaoPolitica,
          aceite: canal.aceite,
          escolha: opcao,
          meio: m.meio,
          valorMenor: valor,
          confirmar: true,
          ...(faixa ? { piso: faixa.piso } : {}),
        }
      : undefined;
  const valida = p && escolha && compativel(p, escolha);
  const pendente = itens.some(
    (i) =>
      i.pagamento === "pendente" ||
      i.efeito === "revisao" ||
      i.efeito === "pendente",
  );
  /** Consulta somente leitura, inclusive após falha de comunicação. */
  async function atualizar() {
    if (!cliente || trava.current) return;
    trava.current = true;
    aguardar(true);
    falhar("");
    revisar(false);
    try {
      const r = await cliente.consultarApoios();
      if (r.tipo !== "sucesso") {
        falhar("Consulta indisponível. Atualize antes de continuar.");
        exibir(undefined);
        return;
      }
      exibir(r.dados.canal);
      historico(r.dados.itens);
      // Uma atualização antes do pagamento não deve perder a preferência em aberto.
      const atual = r.dados.itens.find(
        (i) => i.referencia === envio?.referencia,
      );
      if (
        (atual &&
          (atual.pagamento !== "pendente" || atual.efeito === "revisao")) ||
        (envio &&
          !envio.referencia &&
          r.dados.itens.some((i) => i.pagamento === "pendente"))
      )
        enviado(undefined);
    } finally {
      aguardar(false);
      trava.current = false;
    }
  }
  useEffect(() => {
    void atualizar();
  }, [cliente]);
  // Mover o foco na renderização da revisão, antes que uma nova edição comece.
  useLayoutEffect(() => {
    if (revista || envio) foco.current?.focus();
  }, [revista, envio]);
  /** O botão de retorno do provedor nunca concede acesso. */
  async function confirmar() {
    if (trava.current || !revista || !valida || !escolha || pendente) return;
    const beneficio = faixa ? prazo(faixa) : "Sem benefícios";
    trava.current = true;
    aguardar(true);
    try {
      if (!cliente) {
        enviado({ referencia: "EX-008", beneficio });
        return;
      }
      const r = await cliente.criarApoio(escolha, {
        chave: crypto.randomUUID(),
      });
      if (r.tipo === "erro") {
        if (r.status === 409 || r.status === 400 || r.status === 403) {
          falhar(
            "A oferta ou a sessão mudou, ou há uma operação pendente. Atualize os apoios antes de rever o valor.",
          );
          exibir(undefined);
          revisar(false);
        } else {
          enviado({ referencia: "", beneficio });
          falhar(
            "Sem confirmação. Consulte o histórico ou o atendimento antes de qualquer nova tentativa.",
          );
        }
        return;
      }
      enviado(
        r.tipo === "pendente"
          ? { referencia: r.operacao, beneficio }
          : {
              beneficio,
              referencia: r.dados.contratacao,
              url: r.dados.checkout,
              expira: r.dados.expiraEm,
            },
      );
    } finally {
      aguardar(false);
      trava.current = false;
    }
  }
  return (
    <div class={estilo.apoio}>
      <div class="linha">
        <h2>Apoio voluntário</h2>
        <button onClick={voltar} disabled={ocupado}>
          Voltar ao produto
        </button>
      </div>
      <Mensagem ocupado={ocupado} erro={erro} />
      {envio ? (
        <section class={css.painel}>
          <h3 tabIndex={-1} ref={foco}>
            {cliente ? "Aguardando confirmação" : "Simulação concluída"}
          </h3>
          <p>
            {reais(valor)} · {envio.beneficio}
          </p>
          {envio.referencia && (
            <p>
              Protocolo <code>{envio.referencia}</code>
            </p>
          )}
          {cliente ? (
            <>
              <p>
                Consulte a situação antes de iniciar outro pagamento. Se já
                pagou, aguarde a verificação.
              </p>
              {envio.url && (
                <a
                  class="botao"
                  href={envio.url}
                  rel="noreferrer"
                  onClick={(e) => {
                    if (Date.now() >= Date.parse(envio.expira!)) {
                      e.preventDefault();
                      falhar("Link vencido. Atualize os apoios.");
                    }
                  }}
                >
                  Abrir pagamento de teste
                </a>
              )}
            </>
          ) : (
            <p>
              Nenhuma cobrança foi feita. O acesso permanece igual nesta prévia.
            </p>
          )}
        </section>
      ) : canal && p && m && !pendente ? (
        <div class={css.dupla}>
          <section>
            <span class="rotulo">Acesso gratuito por padrão</span>
            <p>
              {canal.responsavel} · {p.finalidade}
            </p>
            <table>
              <caption>Compare as opções</caption>
              <thead>
                <tr>
                  <th scope="col">Contribuição</th>
                  <th scope="col">Acesso</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Grátis</th>
                  <td>{p.gratuito}</td>
                </tr>
                <tr>
                  <th scope="row">Doação livre</th>
                  <td>Sem mudança nos direitos atuais.</td>
                </tr>
                {p.faixas.map((f, i) => (
                  <tr key={f.piso}>
                    <th scope="row">
                      A partir de {reais(f.piso)}
                      {p.faixas[i + 1]
                        ? " e abaixo de " + reais(p.faixas[i + 1].piso)
                        : ""}
                    </th>
                    <td>{prazo(f)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              {p.uso} O prazo começa na confirmação do pagamento. Períodos
              sobrepostos não se somam. Um valor maior na mesma faixa mantém o
              benefício.
            </p>
            <p>
              {p.devolucao} {p.contestacao}
            </p>
            <button onClick={voltar} disabled={ocupado}>
              Continuar sem contribuir
            </button>
            {!cliente && (
              <details>
                <summary>Exemplo de ação sem pagamento</summary>
                <p>
                  Uma publicação voluntária verificada libera duas horas de
                  leitura. A prova vale uma vez. Sem verificação, o acesso
                  gratuito continua.
                </p>
                <p>
                  Campanha fictícia e inativa. Nenhuma publicação ou indicação é
                  enviada.
                </p>
                {prova ? (
                  <p role="status">
                    Prova simulada aceita. Bônus de 2 horas, sem cobrança.
                    Recibo EX-BONUS. Para contestar, informe o recibo ao
                    atendimento.
                  </p>
                ) : (
                  <button onClick={() => simularProva(true)}>
                    Simular prova verificada
                  </button>
                )}
              </details>
            )}
          </section>
          <section class={css.painel}>
            <h3>Contribuição única</h3>
            <p>Sem assinatura ou renovação.</p>
            <fieldset
              disabled={ocupado}
              onInput={() => revisar(false)}
              onChange={() => revisar(false)}
            >
              <label>
                Valor em reais
                <input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={texto}
                  placeholder="Ex. 12,50"
                  aria-describedby="limites faixa"
                  onInput={(e) => editar(e.currentTarget.value)}
                />
              </label>
              <label>
                Meio de pagamento
                <select
                  value={m.meio}
                  onChange={(e) =>
                    selecionar(e.currentTarget.value as typeof meio)
                  }
                >
                  {p.meios.map((x) => (
                    <option value={x.meio}>
                      {x.meio === "pix" ? "Pix" : "Cartão à vista"}
                    </option>
                  ))}
                </select>
              </label>
              <p id="limites">
                De {reais(m.minimo)} a {reais(m.maximo)} por pagamento.
              </p>
              <fieldset>
                <legend>Escolha o efeito</legend>
                {(["dispensar", "receber"] as const).map((x) => (
                  <label class={estilo.radio}>
                    <input
                      type="radio"
                      name="efeito"
                      checked={opcao === x}
                      onChange={() => escolher(x)}
                    />
                    {x === "dispensar"
                      ? "Doar sem benefícios"
                      : "Receber o benefício da faixa"}
                  </label>
                ))}
              </fieldset>
            </fieldset>
            <p id="faixa" role="status">
              {texto && (valor < m.minimo || valor > m.maximo)
                ? "Informe um valor dentro dos limites, com até duas casas decimais."
                : opcao === "receber" && !faixa
                  ? "Valor abaixo do primeiro piso. Ajuste o valor ou dispense o benefício."
                  : !opcao
                    ? "Escolha se deseja receber benefícios."
                    : faixa
                      ? prazo(faixa)
                      : "O acesso permanece igual."}
            </p>
            {revista && valida ? (
              <>
                <h3 tabIndex={-1} ref={foco}>
                  Total de {reais(valor)}
                </h3>
                <p>
                  {m.meio === "pix" ? "Pix" : "Cartão à vista"} ·{" "}
                  {faixa ? prazo(faixa) : "Sem benefícios"} · versão{" "}
                  {p.versaoPolitica}
                </p>
                <button
                  class="botao"
                  disabled={ocupado}
                  onClick={() => void confirmar()}
                >
                  {cliente ? "Confirmar e continuar" : "Simular contribuição"}
                </button>
              </>
            ) : (
              <button
                class="botao"
                disabled={!valida || ocupado}
                onClick={() => revisar(true)}
              >
                Revisar contribuição
              </button>
            )}
          </section>
        </div>
      ) : (
        !ocupado &&
        !erro && (
          <p>
            {pendente
              ? "Há uma operação em análise. Aguarde a confirmação ou procure o atendimento."
              : "Apoio indisponível para este produto. O acesso atual continua igual."}
          </p>
        )
      )}
      {cliente && (
        <section>
          <h3>Últimos apoios</h3>
          <button disabled={ocupado} onClick={() => void atualizar()}>
            Atualizar apoios
          </button>
          {itens.map((i) => (
            <article class={css.lista} key={i.referencia}>
              <div>
                <h4>
                  {reais(i.valorMenor)} · {data(i.criado)}
                </h4>
                <p>
                  Pagamento {i.pagamento} · {efeitos[i.efeito]}
                </p>
                <p>
                  {i.faixa ? prazo(i.faixa) : "Sem benefícios"}
                  {i.fim ? " · Fim em " + data(i.fim) : ""}
                </p>
                <code>{i.referencia}</code>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
