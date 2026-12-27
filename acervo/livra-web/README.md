<!-- Livra.me · https://github.com/livra-me/livra.me · JeanCarloEM.com · MPL-2.0 (LICENSE) · RCF.md · Revisão com IA na FT-023 -->
<h1 align="center">
  <img src="src/web/imagens/marca.svg" alt="Livra.me" width="285">
</h1>

<p align="center"><strong>Simule uma meta ou uma renda e veja quanto o dinheiro projetado compraria hoje.</strong></p>

<p align="center">
  <a href="config/core.json"><img src="https://img.shields.io/badge/CORE-v0.1.22-2378b6" alt="Versão do CORE usada pela interface, 0.1.22"></a>
  <a href="https://github.com/livra-me/livra.me/actions/workflows/publicar.yml?query=branch%3Amain"><img src="https://github.com/livra-me/livra.me/actions/workflows/publicar.yml/badge.svg?branch=main" alt="Aplicação e boletim na branch main"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licen%C3%A7a-MPL--2.0-17375f" alt="Licença MPL-2.0"></a>
</p>

<p align="center">
  <a href="https://www.livra.me/#calcular">Abrir o simulador</a> ·
  <a href="https://www.livra.me/#mapa">Escolher um objetivo</a> ·
  <a href="https://github.com/livra-me/core#readme">Integrar o CORE</a>
</p>

O **Livra.me** é a interface web do [Livra.me CORE](https://github.com/livra-me/core). Você escolhe uma pergunta e informa o que já sabe. O CORE calcula o plano no navegador. A interface apresenta a resposta, as premissas e o caminho do dinheiro em gráficos e extratos.

## Quando usar

- **Planejar uma compra.** Informe o preço de hoje e o prazo para descobrir [quanto guardar por mês](https://www.livra.me/#pm). Se já souber quanto cabe no orçamento, veja [quando alcançará a meta](https://www.livra.me/#nmo).
- **Preparar a aposentadoria.** Estime [quanto precisa ter ao se aposentar](https://www.livra.me/#xai) ou [quanto poderá retirar por mês](https://www.livra.me/#pa).
- **Avaliar uma renda.** Informe a retirada desejada e veja [por quanto tempo ela pode durar](https://www.livra.me/#na) nas condições escolhidas.

## Faça uma primeira simulação

1. Abra [Quanto vou acumular?](https://www.livra.me/#xmf) e informe um depósito mensal de **R$ 100** por **12 meses**. Mantenha o capital inicial e os reajustes em zero.
2. Em rentabilidade, escolha **Customizada** e informe **0%**. Em **Inflação**, selecione **Informar minha taxa** e use **0%**.
3. Selecione **Calcular meu plano**. O resultado esperado é **R$ 1.200,00**. Abra o extrato mensal para conferir os 12 depósitos.

Agora altere apenas a inflação para **0,5% ao mês** e repita o cálculo. O saldo continua em R$ 1.200,00, mas equivale a **R$ 1.130,28 em dinheiro de hoje**. Os resultados são projeções e dependem das taxas informadas.

## Por que usar a interface

- **Compare cenários.** Troque uma premissa de cada vez e veja o efeito de outra taxa de rendimento ou inflação sobre o plano de referência.
- **Confira os números.** Acompanhe saldo, juros, fluxos e preços no gráfico. Consulte o extrato mensal ou anual e baixe o relatório em PDF.
- **Retome um plano.** Guarde a simulação na aba atual ou autorize a gravação de premissas no aparelho para reutilizá-las mais tarde.
- **Consulte as referências.** Veja os [indicadores disponíveis](https://www.livra.me/#dados-publicos) e use taxas próprias quando as referências históricas não representarem seu cenário.

O cálculo roda em um Web Worker, separado da tela. As entradas financeiras não são enviadas ao CDN do CORE nem ao produtor de indicadores. O pacote offline inclui o motor de cálculo, a ajuda e o catálogo.

## Desenvolvimento local

Use Node.js 24 e npm. O primeiro acesso precisa de rede para baixar as dependências e a versão do CORE fixada em [config/core.json](config/core.json).

```sh
npm ci
npm run dev:web
```

Abra o endereço local exibido pelo Vite. Para testar e gerar o site estático em `dist/web/`, execute em outro terminal na raiz do projeto.

```sh
npm test
npm run build
```

### Como trocar a paleta

No **Menu**, escolha a **Paleta**. O sol e a lua no cabeçalho alternam o modo claro ou escuro. Cada escolha vale na hora e fica salva neste navegador, inclusive para artigos e guias. Para voltar aos padrões, use **Preferências → Remover preferências**.

Os três campos de [config/tema.json](config/tema.json) controlam a aparência da aplicação.

| Campo | Padrão | Valores |
| --- | --- | --- |
| `paleta` | `"indigo"` | `"indigo"`, `"petroleo"`, `"grafite"` ou `"original"`. Veja a [comparação visual](docs/paletas/README.md). |
| `modo` | `"claro"` | `"claro"` ou `"escuro"` |
| `permitirEscolha` | `true` | Com `false`, o site usa os padrões, inclui só a paleta configurada, oculta os controles e mantém as escolhas anteriores guardadas, sem ler ou gravar preferências. |

Cada escolha salva substitui apenas o padrão correspondente. Com armazenamento bloqueado, a troca vale até sair da página. O Vite aplica o JSON no desenvolvimento e no próximo `npm run build`. Publique o pacote para atualizar o site. Execute `node tests/paletas.mjs` para conferir as combinações no Chrome sem editar o JSON.

### Como o CORE chega ao navegador

O [instalador](scripts/core.mjs) confere o tamanho e o SHA-256 dos módulos recebidos de `cdn.livra.me`. O build incorpora os arquivos verificados ao site. O cache é local e descartável. Para baixar e verificar todos os módulos novamente, execute `node scripts/core.mjs --renovar`.

O [worker do simulador](src/web/calculo.worker.ts) usa o perfil decimal 2.2. Ao mudar a versão, alinhe os tipos em [tsconfig.json](tsconfig.json) com a versão fixada. Uma troca para WebAssembly exige demonstrar equivalência e benefício para esse perfil.

<details>
<summary><strong>Indicadores, regressão e publicação</strong></summary>

O [boletim v1 de indices.jcem.pro](https://indices.jcem.pro/indicadores.json) fornece as séries, estatísticas, composições e perfis das janelas padrão. O [workflow semanal](.github/workflows/publicar.yml) executa `npm run atualizar`. O [importador](scripts/renovar.mjs) verifica integridade, vigência e sobreposição do histórico, mantém a última base válida em caso de falha e trata renda e PTAX separadamente.

O navegador lê apenas `/indicadores.json` da própria aplicação. Para janelas personalizadas, o simulador usa as observações desse mesmo boletim. A atualização local não publica o site.

Com Chrome, use `npm run publish` para conferir a entrega local. Depois do build, `node tests/telas.mjs` e `node tests/navegacao.mjs` ampliam a regressão. Acrescente `--online` a esses testes para verificar o site publicado.

A publicação com `npm run publish -- --enviar` exige a branch `dev` sincronizada, renova o pacote, executa os testes e promove `main` por avanço linear. O GitHub Pages recebe apenas `dist/web/`. Para reverter, restaure a versão e os hashes do CORE, os tipos e o boletim anteriores e refaça o build.

</details>

## Documentação e suporte

- [Contratos da interface](RCF.md) — consulte as regras de experiência, acesso, planos, conteúdo, mobilidade e dados.
- [Componentes](docs/componentes.md) — veja os critérios de escolha do catálogo e dos controles.
- [Matriz de transferência](https://github.com/livra-me/core/blob/69d4a85/docs/separacao.md) — acompanhe a divisão de responsabilidades entre a aplicação e o CORE.
- [Frentes em andamento](handoff.md) — acompanhe a qualificação da integração com o CORE.
- [Guia de governança](AGENTS.md) — confira as regras do repositório antes de contribuir.

Para [relatar um problema na interface](https://github.com/livra-me/livra.me/issues), informe o navegador, o objetivo escolhido e os passos para reproduzir o caso com dados fictícios. Para dúvidas sobre as fórmulas ou a integração, consulte o [projeto do CORE](https://github.com/livra-me/core).

[JeanCarloEM.com](https://jeancarloem.com) · [Site](https://www.livra.me/) · [Repositório da interface](https://github.com/livra-me/livra.me)

As fontes próprias seguem a [Mozilla Public License 2.0](LICENSE). Marcas, conteúdo e dados de terceiros mantêm seus respectivos direitos e atribuições.
