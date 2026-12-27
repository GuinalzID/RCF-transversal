# Validação da aplicação web · FT-085

## Fronteira e reprodução

A UI resolve os nomes de módulos do [contrato](../contrato/api.json) pelas [declarações](../contrato/types/core/modulos.d.ts). A versão e o SHA-256 de execução ficam na [configuração](../src/config/core.json). A versão base dos tipos indica o ponto de partida do desenvolvimento. A versão 0.1.15 foi publicada e conferida em produção.

Para um ensaio anterior à publicação, usar o ESM gerado por [85f8947](https://github.com/LucroDeBordo/core/tree/85f8947) conforme o [guia do CORE](https://github.com/LucroDeBordo/core/blob/dev/docs/core.md). Disponibilizar somente esse artefato como `.cache/ensaio/lucrodebordo-core-es2024-web.mjs` no ambiente de testes. A aplicação publicada não lê essa pasta. Sem o arquivo, a preparação tenta o endereço de produção e exige o mesmo hash. Não usar um servidor público alternativo para a calculadora.

Após `npm ci`, com Chrome instalado, executar na raiz da aplicação.

```sh
npm run app:verify
node scripts/resiliencia.mjs
node docs/ux/criacao.mjs --ensaio
node scripts/conferir-site.mjs --ensaio
```

O ensaio intercepta a URL exata em navegador descartável. Sem `--ensaio`, os dois últimos comandos consultam o CDN real. `node scripts/ensaio.mjs --origem` exige resposta HTTPS 200 sem redirecionamento, MIME de JavaScript, CORS compatível e hash esperado, inclusive com cache local povoado.

## Evidência de 26/12/2026

- 35 testes em 14 arquivos, tipos, lint, build e inventário de saída. 938 testes na origem, incluindo os do motor.
- Criação e reabertura em 320, 390, 768 e 1366 px. Veículos elétrico, híbrido plug-in, híbrido e combustão. Temas alternados, serviços múltiplos, custos, resumo e detalhamento.
- Em 390, 768 e 1366 px, para 20 dias e 120 km por dia, resultados de R$ 288,82, R$ 938,24, R$ 1.587,65 e R$ 2.237,06 nas jornadas de 4, 6, 8 e 10 horas. Síntese A4 em uma página.
- A interrupção e a adulteração da resposta não executaram código divergente. O botão de recuperação e o cache íntegro funcionaram. A falha de transferência do painel sob demanda preservou o editor e o resumo.
- Soma gzip pelo Node, uma vez por arquivo da entrada e seus imports estáticos no manifesto Vite, mais o módulo externo. A referência integrada mediu 231.556 bytes. A aplicação separada mediu 227.033 bytes. A transferência de ferramentas sob demanda acrescenta cerca de 24 kB gzip. O uso completo ainda pode transferir mais dados. Essa comparação não mede latência ou economia no celular.

## Entrega e retorno

A publicação do consumidor usa exclusivamente LucroDeBordo/lucrodebordo. Confirmar o contrato ao vivo antes de acionar os mecanismos herdados de release e Pages. Os testes em loopback não provam disponibilidade da origem. Exigir versão anterior recuperável, continuidade do endereço, certificado válido e teste de retorno. Comparar o SHA do deploy com a revisão de main, os bytes de index.html com o build e repetir `node scripts/conferir-site.mjs --publicado`. A origem ainda não foi transferida.

O [inventário consolidado](https://github.com/LucroDeBordo/core/blob/dev/.ia.rules/state/contexts/FT-081/master.md) conserva as FTs e os critérios das cinco issues de origem. A [issue local #1](https://github.com/LucroDeBordo/lucrodebordo/issues/1) tem [estudo independente](cores/estudo.md) em 1571286. A aprovação de 0990c41 cobre o fluxo e a documentação da criação. A identidade cromática continua sem autorização de adoção.

A revisão 261b164 recebeu o [protótipo aprovado](ux/index.html) e a [marca](marca/README.md), isolados de src e de dist. A versão de desenvolvimento usa exclusivamente o artefato TS transpilado do CORE. A aplicação não distribui o motor. O caminho JS + WASM é um destino autônomo alternativo do CORE.

A lista em [versao-homologada.cjs](../scripts/versao-homologada.cjs) começa vazia. Só registrar a combinação de versão, revisão e SHA-256 após conferir no CORE a execução de todos os artefatos finais contra a mesma suíte. Os hooks locais e workflows rejeitam a versão atual antes de publicar. O ensaio de pacote anterior ocorreu antes de introduzir esta condição.

## Revalidação de 27/12/2026

Em `8b3abf0`, o navegador rejeitou o módulo adulterado em cache e preservou o dado local durante a indisponibilidade da rede. Ao tentar de novo, recebeu o ESM histórico íntegro, substituiu a cópia e reabriu sem buscar o CORE na rede. Outro contexto iniciou com acesso ao cache negado. O ensaio usa uma resposta local controlada. A aplicação continua exigindo o SHA-256 de `a955a66`.

O fluxo aprovado passou em 320, 390, 768 e 1366 px com os quatro tipos de veículo. Em 390, 768 e 1366 px, a conferência do site validou o resumo, a exportação e a impressão em uma folha A4. Os testes automatizados não atestam uso real com tecnologia assistiva. A consulta ao domínio vigente retornou HTTP 200. O nome do CDN não resolveu e a API Pages do consumidor retornou 404. Continuam pendentes a homologação do CORE e o teste de continuidade e reversão em produção.

### Recuperação por teclado e preservação entre navegações

Em `b68ce53`, o Chrome confirmou o nome e a descrição do diálogo na árvore de acessibilidade. O foco inicia em **Tentar novamente**, permanece ali após Escape e permite acionar a recuperação com Enter ou Espaço. A prova usa o ESM histórico em loopback. O teste passou a inicializar o dado de controle somente ao abrir o contexto do navegador. Antes disso, a reinicialização em cada navegação podia ocultar uma perda. A nova prova confirmou a persistência inclusive depois da recarga com cache adulterado, sem reinserir o valor. Exportação e A4 passaram em 390, 768 e 1366 px. Continuam pendentes o uso com leitor de tela, a origem real do CORE e a reversão em produção.

## Verificação da origem em 27/12/2026

O [deploy do CORE](https://github.com/LucroDeBordo/core/actions/runs/52079040333) substituiu a aplicação antiga por [catalogo.json](https://cdn.lucrodebordo.jcem.pro/catalogo.json), com lista vazia de versões. O consumidor recebeu HTTP 200 via HTTPS, MIME `application/json`, CORS `*` e 15 bytes com SHA-256 `2e1334c1de3f24fe9f81996a001cdb7c085f76467202b95c9714acaa8c0bab95`. A raiz do CDN, `/index.html` e o caminho configurado `/v0.1.15/lucrodebordo-core-es2024-web.mjs` devolveram 404. A raiz da aplicação também devolveu 404. A publicação autorizada abrange somente o catálogo.

A resolução DNS e a conexão HTTPS foram confirmadas. A [verificação de versão](../scripts/versao-homologada.cjs) recusou a referência experimental de `a955a66`. O login está desativado. Para avançar, é necessário homologar a mesma revisão do CORE em todos os destinos, fixar os bytes e a versão liberados, validar a origem real sem interceptação e comprovar continuidade e reversão. O ensaio local continua separado dessa prova.

## Integração da candidata 0.1.15

A aplicação usa apenas as declarações e o endereço versionado do CORE. O módulo ES2024 de [af40ade](https://github.com/LucroDeBordo/core/commit/af40ade5efab5bbbd1f313001b5f8edca57f0678) tem SHA-256 `b522a9082ef159fdefa6b3ef4a579c0018dfb69f5e4e848c9d0600614e2b27b4`. O ensaio rejeita uma revisão inválida ou uma versão incompatível com o contrato. O ESM fica no cache de testes e fora de dist.

Passaram os 36 testes em 15 arquivos, a verificação de tipos, o lint e o inventário da aplicação. No Chrome, a recuperação por teclado preservou os dados. A criação passou com quatro tipos de veículo em 320, 390, 768 e 1366 px. O fluxo de cálculo e reimportação imprimiu uma folha A4 por execução em 390, 768 e 1366 px. A origem foi simulada com os bytes efetivos. Faltam ensaio com leitor de tela, matriz final aceita, CDN público e retorno da implantação.

## CORE 0.1.15 em produção

A [matriz de 85f8947](https://github.com/LucroDeBordo/core/blob/85f8947/scripts/consolidar-provas.mjs) foi validada com 30.097 casos em 15 alvos. O [resultado](https://github.com/LucroDeBordo/core/blob/69e9d84/docs/matriz-85f8947.json) identifica os bytes exatos da [release](https://github.com/LucroDeBordo/core/releases/tag/v0.1.15). A configuração fixa a revisão do motor e o SHA-256 do ESM. A aplicação recebeu o módulo real pelo [CDN](https://cdn.lucrodebordo.jcem.pro/catalogo.json) e passou no Chrome pelas quatro larguras, pela reimportação e pela impressão em uma folha A4. O ensaio de recuperação usa falhas simuladas para testar a recusa e o cache.

O Vite escreve em `dist/site`, separado das releases. O CI compara o manifesto e extrai o pacote verificado para o teste de navegador. O Pages exige o mesmo ZIP público, com os mesmos hashes. Uma reconstrução não promove uma versão. A primeira implantação parte de HTTP 404. Para recuperar esta versão sem reativar a aplicação monolítica, redisponibilizar o ZIP verificado pelo fluxo oficial e conferir o catálogo, a versão do módulo e os arquivos públicos.

## Aplicação publicada em 27/12/2026

A [release v0.1.15](https://github.com/LucroDeBordo/lucrodebordo/releases/tag/v0.1.15) da aplicação saiu em 352e875 pelo [workflow de release](https://github.com/LucroDeBordo/lucrodebordo/actions/runs/52145970992). O primeiro ensaio de implantação parou antes de acessar o ambiente de produção. A verificação de origem não gravava a cópia usada nos testes de falha de rede em runner limpo. A correção em 9e5ed07 preparou essa dependência isolada e manteve o pacote intacto.

O [Pages](https://github.com/LucroDeBordo/lucrodebordo/actions/runs/52146461999) instalou o ZIP de 548.101 bytes com SHA-256 `14c7f6598fc6fdc0af263d488455b0fb15eebc0c039e7625fa285c17e1f122b1`. Os 18 arquivos no [site](https://lucrodebordo.jcem.pro/) coincidiram byte a byte com a instalação local. A raiz respondeu 200 com o hash de index.html, `f6433a8559a5627c705ae05b4890032d77f9465c0c56df9adc2a34cbf7ded4ed`. O CDN respondeu 200 no catálogo e 404 na raiz e em index.html. A partir da origem do site, TS e WASM passaram na comparação de projeção, arquivo inválido e diagnóstico em inglês. A aplicação utiliza o ESM de TS puro.

### Recuperação

Esta é a primeira publicação independente. O estado imediatamente anterior era 404 por decisão do mantenedor. A referência recuperável passou a ser o pacote íntegro de 0.1.15. Com árvore limpa na revisão do Pages, `npm run publish` [restaurou o mesmo pacote](https://github.com/LucroDeBordo/lucrodebordo/actions/runs/52146778014). As sete amostras HTTPS antes, durante e depois da operação devolveram 200 e o mesmo SHA-256. A conferência dos 18 arquivos foi repetida sem divergência. O ensaio comprova a reaplicação da versão íntegra. Não houve retorno entre duas versões independentes nem restauração do monólito.

Ver [validação da interface](ux/validacao.md#produto-instalado-em-27122026) e [sessão com o Narrador](https://github.com/LucroDeBordo/core/blob/32e52b3/docs/validacao-assistiva.md).
