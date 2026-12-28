# Migração · provas e pendências

Revisão de 27/12/2026. [Acervo original](PRESERVACAO.md) · [perfil 1](_RCF/transicao.md) · [frentes](handoff.md) · [matriz por origem](frentes.json). A autoridade do contrato é o [RCF](RCF.md). Nenhuma prova local autoriza corte, mudança de cobrança ou arquivamento.

## O que foi transportado na captura inicial

| Requisito e ativo | Mantenedor e revisão | Prova local | Antes do aceite |
| --- | --- | --- | --- |
| [#1](https://github.com/GuinalzID/RCF-transversal/issues/1) · gestor e69e478, árvore completa, legado v1 e FT-002/011 | [assinaturas · 85b11e5](https://github.com/GuinalzID/assinaturas/commit/85b11e5b8a4a3c00453206b49356e2a700929ec2) | Merge 798d053 mantém os 74 commits. Build Node 24.24.0, 79 Vitest e 33 Playwright em Chromium, Firefox e WebKit. Instalação NodeNext e Bundler com o mesmo SHA-512. Catálogo de 1.798 bytes, 3 leituras estáticas sem Worker ou D1 na entrega | Validar FT-011, FT-002, D1 remoto, custos, canais, Mercado Pago, restauração operacional e licença. Workflow histórico condicionado ao repositório antigo. Revisar agendamento antes da transição |
| Identidade e política de provedores · sessões de Livra.me e Lucro de Bordo | [conta · c8deab1](https://github.com/GuinalzID/conta/commit/c8deab14ee5a58fbb6b4d9b57ad86d27a5adb1e2) (privado) | 5 testes, incluindo transação descartável, vínculo ocupado, último acesso, rejeição de nonce, dois emissores sintéticos, SSO, revogação em duas instâncias e integração com o Worker v1 | Qualificar provedores reais e marcas, rotação, expurgo, limites, recuperação e comparação isolada com Better Auth. Não substituir Firebase antes de paridade |
| Consulta antes e depois do cálculo, SDK e perfis | [ServiceProvider · 9c7c589](https://github.com/GuinalzID/ServiceProvider/commit/9c7c589f28017f5903d99717cfd2fcf3a226d467) | 2 testes do bundle e ensaio integrado com a Conta. Expiração em voo requer 2 leituras e 1 cálculo. Troca de cliente, ausência de vínculo e saída impedem entrega | Comprovar perfis nos apps reais, bloqueio em outras abas, consentimento, acessibilidade, permanência, benefício não financeiro e representação pública versionada |
| [#2](https://github.com/GuinalzID/RCF-transversal/issues/2) · estudo e referência inativa | [mirroring-from-free-to-paid · 4402efa](https://github.com/GuinalzID/mirroring-from-free-to-paid/commit/4402efa42ca244361626e5ba4d4b1df98965dd43) (privado) | 11 testes com API simulada, Git local, recuperação e publicação configurável e actionlint 1.7.12. [Issue de implementação com estudo integral](https://github.com/GuinalzID/mirroring-from-free-to-paid/issues/1) | Aprovação operacional do par, termos, orçamento e ensaio de envio e retorno em Publicados. Sem autorização para alterar o hub neste trabalho |

O histórico original do gestor fica no acervo e no novo repositório. A origem permanece operacional. Os recortes de consumidores são referência e casos de paridade, sem duplicar a propriedade do motor. O cliente comercial v1 continua mantido em Assinaturas durante a compatibilidade. ServiceProvider integra suas entradas públicas por hash. Não lançar os pacotes privados de desenvolvimento.

## Entradas do gestor e provas de preservação

Na passagem de `jcempro/assinaturas-api@e69e478` para `GuinalzID/assinaturas@85b11e5`, os arquivos de contratos, SDK, migrações e testes abaixo conservaram os mesmos objetos Git. Os links locais apontam para a captura. Para executar, usar o clone do mantenedor na revisão indicada acima.

| Responsabilidade | Entrada e fluxo | Ensaio correspondente |
| --- | --- | --- |
| Contrato v1 | [OpenAPI](acervo/assinaturas-api/contratos/http/v1/openapi.json) e [catálogo e configuração 1.0/1.1](acervo/assinaturas-api/contratos/arquivos) alimentam o [gerador de tipos, rotas e validadores](acervo/assinaturas-api/constructor/gerar.mjs) | [Arquivos](acervo/assinaturas-api/testes/arquivos.test.ts) e [validação do cliente](acervo/assinaturas-api/testes/sdk.test.ts) |
| Cliente comercial | [criarCliente](acervo/assinaturas-api/src/sdk/index.ts) recebe a função obterToken e expõe consultas de direitos, resumo e comprovante | [SDK](acervo/assinaturas-api/testes/sdk.test.ts) e [instalação externa](acervo/assinaturas-api/constructor/consumidor.mjs) |
| Autenticação | O [Worker](acervo/assinaturas-api/src/worker/index.ts) encaminha a validação legada à [sessão](acervo/assinaturas-api/src/worker/identidade/sessao.ts). O destino acrescenta [federação de ensaio](https://github.com/GuinalzID/assinaturas/blob/85b11e5b8a4a3c00453206b49356e2a700929ec2/src/worker/identidade/guinalz.ts) apenas na leitura de direitos configurada para aplicativo | [Identidade legada](acervo/assinaturas-api/testes/identidade.test.ts) e [integração privada entre os três produtos](https://github.com/GuinalzID/conta/blob/c8deab14ee5a58fbb6b4d9b57ad86d27a5adb1e2/test/conta.test.mjs) |
| Pagamento e conciliação | [Mercado Pago](acervo/assinaturas-api/src/worker/pagamentos/mercadopago.ts), [eventos](acervo/assinaturas-api/src/worker/pagamentos/eventos.ts) e [apoios](acervo/assinaturas-api/src/worker/pagamentos/apoios.ts) | [Provedor](acervo/assinaturas-api/testes/mercadopago.test.ts), [apoio](acervo/assinaturas-api/testes/apoio.test.ts) e [reprocessamento, duplicatas e estorno](acervo/assinaturas-api/testes/worker.test.ts) |
| Consulta híbrida e persistência | [Leitor público](acervo/assinaturas-api/src/sdk/publico.ts), [revalidação](acervo/assinaturas-api/src/sdk/hibrida.ts), [consulta privada](acervo/assinaturas-api/src/worker/http/hibrida.ts) e [D1 0001–0006](acervo/assinaturas-api/migracoes/d1) | [Vigência no navegador](acervo/assinaturas-api/testes/browser/hibrida.spec.ts) e [restauração após 0006](acervo/assinaturas-api/testes/restauracao.test.ts) |

No [estado do gestor](acervo/assinaturas-api/.ia.rules/continue.ia), a FT-002 mantém homologação de provedores, D1 remoto, cotas e distribuição em andamento. A FT-011 aguarda aceite da consulta híbrida após as quatro etapas locais. Os identificadores dessas frentes pertencem ao gestor e não alteram o estado das frentes homônimas do RCF transversal.


## Ponto de controle da captura

As cinco pontas locais conferem com [inventario.json](inventario.json). As árvores estavam limpas. Gestor e Livra.me web tinham respectivamente 30 e 4 commits locais além das remotas dev 5c21b45 e 72062c5. As três outras pontas coincidiam com dev. A FT-001 do gestor ainda indicava validação pendente no arquivo capturado. O adendo de aceite foi reconciliado no destino conforme o registro ao final. FT-053 do Lucro é a transferência de uma frente, com dois documentos de origem. FT-034 do Livra.me web pertence às séries. Não confundir com a homônima do Lucro.

Os dois TODO.ia.md de Livra.me tinham o mesmo blob 7979c33 sem itens de integração após o cabeçalho. A fila de LucroDeBordo/core 5200b5c preserva v16, painéis, despesas e separação de CORE e UI em suas origens. A transição de login do web permanece vinculada à FT-053. A fila histórica 5837386 não é um segundo ponto de execução. Não foram encontrados TODOs canônicos no gestor ou no web do Lucro.

| Origem | Estado na captura | Demanda | Tratamento |
| --- | --- | --- | --- |
| [jcempro/assinaturas-api#2](https://github.com/jcempro/assinaturas-api/issues/2) | aberta | Avaliar e viabilizar reciprocidade por indicação com vínculo verificável e bônus de acesso gratuito | Indicação inativa, falta decisão e prova legítima |
| [jcempro/assinaturas-api#1](https://github.com/jcempro/assinaturas-api/issues/1) | aberta | Implementar doações e reciprocidade funcional sem assinatura por contribuições financeiras e não financeiras | APO1–6, preservar aceite local da FT-008 e vedação de lançamento |
| [livra-me/core#8](https://github.com/livra-me/core/issues/8) | aberta | Bloquear releases até que Rust entregue o CORE completo e autônomo em todos os alvos nativos e WASM | Dependência do consumidor, manter bloqueio de release e motor na origem |
| [LucroDeBordo/lucrodebordo#1](https://github.com/LucroDeBordo/lucrodebordo/issues/1) | encerrada | Estudar e comparar direções cromáticas para a identidade visual do Lucro de Bordo | Histórico da origem, sem transferência de responsabilidade |
| [livra-me/livra.me#3](https://github.com/livra-me/livra.me/issues/3) | encerrada | Estudo e avaliação de novas paletas de cores para a identidade visual do Livra.me | Histórico da origem, sem transferência de responsabilidade |
| [LucroDeBordo/core#5](https://github.com/LucroDeBordo/core/issues/5) | encerrada | Desacoplar CORE e UI/UX em produtos independentes e integráveis | Referência de experiência e separação, sem portar o motor |
| [LucroDeBordo/core#4](https://github.com/LucroDeBordo/core/issues/4) | encerrada | Revisar e aprimorar a consistência, clareza e usabilidade da UI/UX do Lucro de Bordo | Referência de experiência e separação, sem portar o motor |
| [livra-me/livra.me#2](https://github.com/livra-me/livra.me/issues/2) | encerrada | Avaliar a viabilidade jurídica e estruturar o modelo de contribuições e reciprocidade do Livra.me | Preservar restrição de apoio em livrame |
| [livra-me/livra.me#1](https://github.com/livra-me/livra.me/issues/1) | encerrada | Identificar a manutenção profissional e disponibilizar consulta de certificação ANBIMA | Histórico da origem, sem transferência de responsabilidade |
| [livra-me/core#7](https://github.com/livra-me/core/issues/7) | aberta | Desacoplar CORE e UI/UX em produtos independentes e integráveis | Dependência do consumidor, manter bloqueio de release e motor na origem |
| [livra-me/core#6](https://github.com/livra-me/core/issues/6) | encerrada | Integrar “Seu produto aqui” às opções do combobox de rentabilidade | Histórico da origem, sem transferência de responsabilidade |
| [livra-me/core#5](https://github.com/livra-me/core/issues/5) | encerrada | Avaliar a necessidade do repositório `livra-me.github.io` | Histórico da origem, sem transferência de responsabilidade |
| [livra-me/core#4](https://github.com/livra-me/core/issues/4) | encerrada | Transferir a governança e o domínio de consolidação de índices e indicadores econômicos para jcempro/indices | Histórico da origem, sem transferência de responsabilidade |
| [livra-me/core#3](https://github.com/livra-me/core/issues/3) | encerrada | Corrigir regressão na animação do Hero da Home | Histórico da origem, sem transferência de responsabilidade |
| [livra-me/core#2](https://github.com/livra-me/core/issues/2) | encerrada | Evoluir o produto para arquitetura híbrida: App Web + publicação de conteúdo Markdown | Histórico da origem, sem transferência de responsabilidade |
| [livra-me/core#1](https://github.com/livra-me/core/issues/1) | encerrada | Adicionar CTA não selecionável ao seletor de rentabilidades | Histórico da origem, sem transferência de responsabilidade |
| [LucroDeBordo/core#3](https://github.com/LucroDeBordo/core/issues/3) | encerrada | [FEATURE/CALCULATOR] Ampliar custos padronizados, implementar custo de reposicionamento e aprimorar persistência e gerenciamento de cálculos | Histórico da origem, sem transferência de responsabilidade |
| [LucroDeBordo/core#2](https://github.com/LucroDeBordo/core/issues/2) | encerrada | [UI/UX/ARCHITECTURE] Reestruturar e segregar configurações por domínio, com painéis especializados e persistência coerente | Histórico da origem, sem transferência de responsabilidade |
| [LucroDeBordo/core#1](https://github.com/LucroDeBordo/core/issues/1) | encerrada | [UI/UX] Reestruturar e aprimorar a interface, a experiência de uso e a apresentação dos resultados | Histórico da origem, sem transferência de responsabilidade |

## Ensaio e reversão

```mermaid
flowchart LR
 A["Acervo auditado"] --> B["Adoção em dev"]
 B --> C["Ensaios locais sintéticos"]
 C --> D{"Paridade, reconciliação e aceite?"}
 D -->|Não| E["Manter autoridade anterior"]
 E --> F["Registrar divergência e repetir ensaio"]
 D -->|Sim| G["Corte supervisionado com backup"]
 G --> H{"Divergência?"}
 H -->|Sim| I["Suspender promoção e conciliar eventos"]
 I --> E
 H -->|Não| J["Observar antes de arquivar o gestor"]
```

1. Em clones completos nas revisões acima, usar Node 24 e instalar dependências pelo lock com scripts automáticos desabilitados. Em Assinaturas executar `npm run build`, `npm test`, `npm run test:lib`, `npm run test:publico` e `npm run test:web` com os navegadores da versão travada.
2. Em ServiceProvider executar `npm run build -- ../assinaturas/dist/sdk` e `npm test`. Na Conta privada, com os vizinhos nesses nomes, usar `INTEGRAR=1` no ambiente e `npm test`. O transporte em memória usa módulos reais e duas bases SQLite locais. Não representa D1 remoto ou login em provedor real.
3. Comparar Livra.me, Lucro e terceiro produto em sequência. Conferir operação gratuita, consentimento, login, troca, pagamento de teste, estorno, falhas e saída. Inventariar ambos os domínios antigos, definir origem separada da API e testar DNS, TLS, CSP, CORS, callbacks, webhooks, chaves, remetentes e reversão antes de alterar clientes.
4. Em divergência, reter tráfego na versão anterior e conciliar revisões, identidade e eventos aceitos. Sem repetir débitos ou efeitos. A janela de transição exige novo inventário e backup restaurável. Até o aceite a volta consiste em manter os serviços originais, sem qualquer migração remota.

As referências de planejamento do RCF foram reconferidas em [Workers](https://developers.cloudflare.com/workers/platform/limits/), [D1](https://developers.cloudflare.com/d1/platform/pricing/) e [limites de D1](https://developers.cloudflare.com/d1/platform/limits/). Não houve medição da conta de produção ou de economia paga.

## Segunda verificação em dev

As cinco revisões locais ainda coincidiram com o inventário. Conferidos os 19 estados de issue nas origens, as duas pontas remotas defasadas do gestor e do Livra.me web e a coincidência dos outros três. O item 3 deste repositório é [PR de preservação](https://github.com/GuinalzID/RCF-transversal/pull/3). Não houve promoção em main.

| Frente e responsável | Mudança por revisão | Evidência reproduzível | Limite para o aceite |
| --- | --- | --- | --- |
| FT-002 · [Conta privada](https://github.com/GuinalzID/conta/commit/778db64e4e3b880fbd16d09497bf016075626173) | Escolha de permanência, falha de revogação, expurgo, suspensão e Worker com limite | 7 testes Node integrados e prova de descoberta com Better Auth em D1 local. Nove jornadas de navegador em duas abas | Operador de identidade deve aprovar e prover os clientes, segredos e callbacks reais. Medir custos e perda de acesso. O laboratório não aprova substituir o adaptador |
| FT-002 · [ServiceProvider](https://github.com/GuinalzID/ServiceProvider/commit/c557b03faba705408ca87060e10ce26eb78a74ee) | Cadastro, publicação assinada, retorno automático, isolamento e franquia derivada de Livra.me com MPL-2.0 | 7 testes de SDK. Três perfis em Chromium, Firefox e WebKit via Conta. Duas abas debitam uma vez. Aviso essencial por perfil e revisão derivado de Lucro de Bordo sob MPL-2.0. Com erro de rede na saída, as duas abas ocultam o conteúdo e o token não retorna ao reabrir | Mantenedores dos produtos devem aprovar o vínculo, perfil e licença. Perfis sintéticos não substituem integração final de Preact e React. Não habilitar prova social sem homologação |
| FT-013 · [Assinaturas](https://github.com/GuinalzID/assinaturas/commit/20c3118de005957f63bb94e8f6579ce0c271d8a3) | Preflight por produto e cache de 300 segundos | 80 Vitest e 33 Playwright. Lista estática com zero consultas e leitura real com uma consulta que recusa a origem desatualizada. SDK instalado em NodeNext e Bundler com mesma integridade. Três leituras estáticas e zero acessos D1 na entrega | A sessão Wrangler no cofre funcionou. A listagem remota não contém a base assinaturas-teste declarada. Não inferir outro alvo. Aguardar operador de dados, pagamento e aceite FT-011. FT-002 histórica segue em homologação |
| FT-004 · [Espelhamento](https://github.com/GuinalzID/mirroring-from-free-to-paid/commit/fa566f7fd24fbe6004d91b3c60658cf6e2abc63c) | Destino manual, regra de mantenedor e extensões oficiais de release e publish | 15 testes Python e dois testes de hooks. actionlint 1.7.12 em três workflows. Avanço de ida e volta com a mesma árvore recuperada. Confirmação local de publish sem envio | Administração do par deve confirmar repositórios, visibilidade, licença, conteúdo e orçamento. Envio, verificação HTTP, custo e reversão reais aguardam o par e autorização no hub |

Com o build dos três projetos pronto, executar na Conta `npm ci --ignore-scripts --prefix ensaio`, `npm test --prefix ensaio` e `node ensaio/navegadores.mjs`. Em espelhamento usar `node .ia.rules/scenarios/release/scripts/release-hooks.js prepare`, `node --test test-hooks.cjs` e `npm run publish -- --check`. Nada disso cria uma release ou abre o hub para publicação.

### Domínios e decisão de transição

A busca pelos dois nomes antigos na revisão e69e478 não encontrou correspondência no gestor. A chave portal no [cadastro do Livra.me](acervo/livra-web/config/produto.json), a [asserção de integração](acervo/livra-web/tests/integracao.test.ts) e o [contrato de planos](acervo/livra-web/_RCF/planos.md) ainda citam o domínio singular. O recorte do core preserva duas solicitações históricas, dois arquivos de protótipo e o estudo de redes. Manter a evidência intacta.

| Superfície | Conferência necessária | Falha e retorno |
| --- | --- | --- |
| conta.id.guinalz.com | DNS, TLS, issuer, OAuth dos dois provedores, retorno de cada produto, chaves e logout | Conservar login anterior e invalidar a sessão de ensaio |
| assinaturas.id.guinalz.com | DNS, TLS, remetentes, CSP do portal e atualização conjunta do cadastro, teste e documentação | Conservar assinatura.jcem.pro e assinaturas.jcem.pro sem encaminhar credenciais |
| API em origem separada | Endereço homologado, CORS do produto, lista estática, Worker, D1, callbacks de pagamento e segredo por canal | Suspender promoção. Reconciliar intenções, pagamentos, estornos e revisões antes de qualquer repetição |
| Instalação | Registro e licença aprovados, versão exclusiva, integridade, reserva de cotas em todos os projetos e pipelines de liberação | Reinstalar revisão válida e restaurar backup auditado sem eliminar eventos posteriores |

O escopo atual nas organizações dos consumidores é de extração não destrutiva. O ensaio não autoriza modificar aplicativos, arquivar o gestor, provisionar a infraestrutura externa nem alterar a cobrança.

## Conciliação após o aceite local de Assinaturas

A tabela de origens acima retrata a captura. Os estados abaixo registram o avanço em dev sem modificar o acervo. A FT-001 do gestor já tinha aceite no adendo 03. A [retificação histórica](https://github.com/GuinalzID/assinaturas/commit/b40a6646de89e3a30e19e79a1853371157235273) e a [confirmação da FT-011](https://github.com/GuinalzID/assinaturas/blob/299de7c24a04a1833b605483ba885576c6f84458/.ia.rules/state/requests/FT-010/adendo-02.md) resolvem as duas pendências de aceite local.

| Destino | Conclusão verificada | O que continua aberto |
| --- | --- | --- |
| [RCF](handoff.md) | FT-001 e FT-003 normativas, preservação das capturas e rastreabilidade | FT-002 para transição e FT-004 para o piloto |
| [Conta](https://github.com/GuinalzID/conta/commit/98792892a12cbf271e6e321e9bc775023870c7ae) | FT-001, sete testes integrados, um comparativo e nove jornadas de navegador | FT-002 requer provedores, ambiente isolado e aceite de integração |
| [ServiceProvider](https://github.com/GuinalzID/ServiceProvider/commit/34dae92c4a8043e7967e9446c98f992bb9725e77) | FT-001, sete testes do SDK e jornadas compartilhadas com Conta | FT-002 requer paridade nos consumidores, licença e canal de distribuição |
| [Assinaturas](https://github.com/GuinalzID/assinaturas/commit/95676f2fdd632f08b989eca175049904b08c5124) | FT-001, FT-011 e FT-012. Build, 85 testes Vitest, 36 Playwright e empacotamento local dos dois Workers com recusa de redirecionamentos | FT-002 para homologação externa e FT-013 para transição, reconciliação e reversão |
| [Espelhamento](https://github.com/GuinalzID/mirroring-from-free-to-paid/commit/a8d7da78414568a8f72941b133c5e580d8925747) | FT-001, quinze testes Python, dois de hooks e três workflows verificados | FT-002 requer par real criado manualmente, orçamento e autoridade sobre Publicados |

A [issue de apoio](https://github.com/jcempro/assinaturas-api/issues/1) continua aberta para a homologação da FT-002. As FT-006, FT-007 e FT-008 preservam parecer, contrato e aceite local. A [comparação entre contas](https://github.com/GuinalzID/assinaturas/commit/7150904f7752a7b80ed6299b4a6c9146ed849070) cobre concessão e reversão sem estender o benefício a outra conta.

A [avaliação de indicação](https://github.com/jcempro/assinaturas-api/issues/2#issuecomment-8135296172) foi encerrada. O [estudo e os diagramas](https://github.com/GuinalzID/assinaturas/blob/95676f2fdd632f08b989eca175049904b08c5124/docs/operacao/indicacao.md) separam a regra de X ações comprovadas por Y terceiros da primeira ativação declarada. A segunda alternativa aceita no máximo uma entrada por produto e titular interno entre URLs, sessões e ciclos. O ensaio não altera os aplicativos. Uma campanha depende de regra e retenção aprovadas, autorização do consumidor e homologação. Não há prova independente do cálculo local, distribuição, implantação ou desligamento da origem.

## Adoção da primeira utilização declarada

A [decisão do titular](https://github.com/GuinalzID/assinaturas/blob/1bf86003a43f7121b9c87f1beb920a20db268aa6/.ia.rules/state/requests/FT-014/request.md) resolve a escolha da regra para o gestor. A [norma IND1–4](https://github.com/GuinalzID/assinaturas/blob/d3050eda2d4a874e9132ca3a6762cd3a288aa793/RCF.md) e a implementação das FT-014 e FT-015 são posteriores ao acervo. A primeira declaração autenticada após aceite pontua uma vez por produto e titular indicado. Não existe nova pontuação por URL, ciclo ou dispositivo. Um ponto não altera o acesso pago ou gratuito.

| Entrega em dev | Evidência conferida |
| --- | --- |
| [Assinaturas](https://github.com/GuinalzID/assinaturas/commit/d3050eda2d4a874e9132ca3a6762cd3a288aa793) | As 11 operações e seis migrações de origem permanecem. A migração 0007 e cinco operações de indicação acrescentam atribuição consentida, registro atômico, total agregado e retirada definitiva. 86 Vitest, 36 Playwright e dois Workers empacotados sem implantação |
| [ServiceProvider](https://github.com/GuinalzID/ServiceProvider/commit/3ed9f9245b8d85e36ad62171ee93e6bec53897f6) | SDK 0.1.0-dev.2 com módulos fixados por SHA-256. Fragmento removido, transação por aba e envio assíncrono sem dados de simulação. Sete testes locais |
| [Conta](https://github.com/GuinalzID/conta/commit/36d09643dcb99390c200b45f7714be1765354b24) | Sete testes de integração e um comparativo local. Escopo opcional, rejeição de token sem permissão e compatibilidade de leitura. Nove jornadas em três navegadores com o fluxo novo habilitado apenas no terceiro perfil sintético |

Ver [roteiro de adoção, falhas e retorno](https://github.com/GuinalzID/assinaturas/blob/d3050eda2d4a874e9132ca3a6762cd3a288aa793/docs/operacao/indicacao.md). O aplicativo decide quando o primeiro uso termina. Preservar a trava do titular e a separação dos bancos por ambiente. Até essa revisão nenhum consumidor real havia sido alterado. A integração a seguir permanece isolada da publicação.

## Homologação local nos consumidores · 27/12/2026

As implementações em homologacao/guinalzid-primeiro-uso acrescentam um modo de compilação isolado. A conferência por merge-tree com as revisões locais 5e1ef80 e c16bccc não encontrou conflito textual. Não houve incorporação ou envio de commits locais de terceiros. Os pacotes padrão continuam sem painel ou chamada ao serviço de convites.

| Revisão conferida | Evidência local |
| --- | --- |
| [Livra.me FT-035 e FT-036](https://github.com/livra-me/livra.me/blob/5141a364192779a973df2e5def3442a4cef73095/docs/guinalzid.md) | Simulador com solução única, 102 testes Vitest e sete de cache e renovação |
| [Lucro de Bordo FT-088 e FT-089](https://github.com/LucroDeBordo/lucrodebordo/blob/31ad583dfe49a017e1c2cea4287621c4a6fade36/docs/guinalzid.md) | Cálculo explícito validado pelo planejador, 36 testes Vitest e motor conferido pelo aplicativo |
| [ServiceProvider 0.1.0-dev.3](https://github.com/GuinalzID/ServiceProvider/commit/b3ac849a53376ade9015ef3046d21fa529e80486) | Sete testes e painel isolado por cadastro e origem, sem vincular a sessão anterior |
| [Conta e roteiro de reprodução](https://github.com/GuinalzID/conta/blob/9add67b8c98d74a5033e964439740d159c15a97a/README.md) | Sete testes, nove jornadas de compatibilidade e seis com os dois consumidores reais no Chromium, Firefox e WebKit |

Em cada aplicativo, o navegador calculou sem pontuar antes do aceite. Após o aceite, o gestor foi retido até o resultado ficar visível. Um POST sem dados de cálculo gerou um ponto, a repetição não reenviou e a retirada removeu o ponto. Foram verificados saída, rejeição de cadastro trocado, módulo ausente e retorno ao pacote padrão. Os testes usam o Worker de Assinaturas em d3050ed, identidade e vínculos sintéticos e bancos SQLite separados. Não medem custos remotos ou prova de identidade externa.

A descoberta da Conta e a raiz de Assinaturas responderam HTTP 404 nas URLs consultadas e as bases conta-teste e assinaturas-teste não estavam na listagem D1 da conta disponível. Não escolher outra conta por inferência. Identificar o ambiente de teste, clientes e callbacks dos provedores e sandbox de pagamentos antes do ensaio remoto. Confirmar licenças de distribuição, tratamento da trava de unicidade após exclusão ou fusão e custos. O retorno local ao build padrão não autoriza desligar o gestor antigo. A distribuição estática ainda depende do par manual e das permissões dos operadores.
