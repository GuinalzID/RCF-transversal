<!-- Gestor de assinaturas | https://github.com/jcempro/assinaturas-api | RCF.md | licença não definida -->
# FT-009 · CPF e consulta de benefícios

**Resultado do terceiro adendo.** [Estudo de viabilidade com medições locais](viabilidade.md). Catálogo geral estático e consulta privada consolidada reduzem o custo de abertura do portal. Manter a identidade fora dos arquivos públicos. Não extrapolar ao uso pago do Livra.me. O estudo complementa a análise documental abaixo e aguarda validação.

Parecer técnico e de negócio solicitado pelo titular no chat de 27/12/2026. [Fonte integral](../../requests/FT-009/request.md) com SHA-256 `268219308574bca832377a435da7cacc46870ea134ea6eb86a0a389d3f614d46`. [Frente](../../fronts/FT-009.ia) de análise, prioridade corrente. Base c306df8, triagem sem recusas indexadas. A proposta abrange assinaturas e contribuições com benefícios. Não altera a FT-002, não inicia a FT-008 nem autoriza publicação, testes com dados reais, mudança do RCF ou implantação.

1/3 · Nesta sessão, confrontar exigência opcional por produto, identificação determinística no navegador e no servidor, consulta distribuída e custo com [RCF](../../../../RCF.md) C1–C5, I1–I4, D1–D3, A1–A4, L4, F1–F3 e APO1–APO6. Conferir o fluxo real, Caminus e fontes primárias.

2/3 · Após o confronto, verificar se cada alternativa preserva titularidade, segregação, acesso, correção de pagamentos e revogação. Separar garantia documental de hipótese de operação. Aceite por parecer com custo por tipo de consulta, casos de falha e decisões anteriores a qualquer mudança de contrato.

3/3 · [Terceiro adendo](../../requests/FT-009/adendo-03.md) de 27/12/2026, SHA-256 `15353e78f1f85606844b862be1e70f8ca02700528986e598535561e025c0c62d`. Sobre 35a56c0, levantar a carga do portal, aferir SQL sintético e comparar cotas, custo marginal, alcance, integração e falhas das alternativas. Entregar recomendação verificável sem ativar serviço ou alterar contrato.

Ensaio local da etapa 3/3 em memória com Miniflare, leituras repetidas e conferência de cardinalidade. O ensaio via entrada padrão exigiu CommonJS para o processo auxiliar e acesso ao loopback bloqueado pelo sandbox. Nenhuma alteração nos serviços. As mudanças simultâneas de FT-002 e FT-008 não integram a base do ensaio.

## Parecer revisto em 27/12/2026

O [primeiro adendo](../../requests/FT-009/adendo-01.md) (SHA-256 `d74d32ccb3e9eb90bc7bf9c1c3944cb330c454b280e9a74ef8257356cf0b9c9b`) esclarece o par de identificadores. O [segundo](../../requests/FT-009/adendo-02.md) (SHA-256 `4b82d7bc2b575c879384c1db2bbb274238d24a778a37cc8d7b0f9b1de54fcff7`) limita a finalidade do CPF à unicidade da pessoa física no login e na eventual contratação. Esta leitura prevalece sobre a interpretação inicial. Não se exige que o consumidor saiba o CPF, consulte uma pessoa pelo documento ou comprove a identidade civil a cada uso.

### Decisão de identidade e conferência

O [Worker](../../../../src/worker/identidade/sessao.ts#L110) já valida o sujeito do provedor e procura o titular interno na [tabela de vínculos](../../../../migracoes/d1/0001-gestor.sql#L8). Proposta de mapeamento a confirmar para a API, sem renomear os dois campos indicados pelo solicitante.

| Informação | Com CPF vinculado | Sem CPF e com produto que o dispensa |
| --- | --- | --- |
| `idPessoa` | Referência opaca e estável do titular no produto | A mesma categoria de referência opaca |
| `idAutenticacao` | Resultado versionado de `gerarHashHibrido` sobre CPF normalizado | ID do sujeito do IdP padrão, contextualizado por emissor, projeto e ambiente |
| Origem do login validado | Sessão do provedor vinculada à pessoa | Sessão do provedor vinculada à pessoa |

O nome `idAutenticacao` designa um identificador de comparação. Conhecer esse valor não autentica uma sessão. Preservar internamente a origem do login nos dois casos. O [OpenID Connect, §5.7](https://openid.net/specs/openid-connect-core-1_0.html#ClaimStability) delimita o significado do sujeito ao emissor.

1. **Vinculação.** Adotar como hipótese a unicidade por ambiente e produto, dado o escopo da configuração. Se o produto exigir CPF, não completar o acesso ao produto nem a contratação pela alternativa sem CPF. Processar o CPF apenas transitoriamente, sem persistir o número. Se navegador e servidor recalcularem, padronizar os 11 dígitos com zeros iniciais, codificação, escopo, parâmetros, versão e representação. Conferir equivalência com dados sintéticos. Um hash livremente enviado pelo cliente não comprova sua origem.
2. **Unicidade na escrita.** Na autoridade de registro, reservar atomicamente cada identificador de CPF para um único `idPessoa` no escopo. Unicidade apenas sobre o par permite dois IDs de pessoa diferentes usarem o mesmo CPF. Impedir também que a mesma pessoa interna adquira dois CPFs ativos. Repetir o vínculo original é idempotente. A mudança de algoritmo não abre nova vaga. A conferência estática posterior não impede duas inscrições simultâneas.
3. **Outro login.** Se o CPF já corresponde a P1 e o login resolve P2, impedir a segunda vinculação independente. Não revelar P1, transferir a compra ou fundir contas automaticamente. Oferecer vinculação explícita com prova dos dois acessos conforme I2, ou recuperação. Um segundo login legitimamente vinculado a P1 continua representando P1. A regra não limita planos, compras, contribuições ou dispositivos.
4. **Consulta.** O produto recebe o par de uma sessão validada e compara ambos com o mesmo registro da API no escopo correto. O consumidor que já recebeu o ID dispensa o número e o recálculo. Só havendo entrada voluntária do CPF no cliente cabe recalcular ali. Par correspondente indica consistência do vínculo. Vigência e revogação continuam verificações próprias. Ler os dois valores do mesmo arquivo público e compará-los entre si não demonstra vínculo com a sessão.

### Casos de controle e limite da garantia

| Situação | Resultado esperado |
| --- | --- |
| P1 e P2 tentam reservar o mesmo CPF ao mesmo tempo | No máximo uma reserva ativa. A outra segue para resolução de conflito |
| Mesmo login tenta contratar como outra pessoa | A sessão determina o titular. Recusar divergência antes do checkout |
| Duas contas diferentes apresentam CPFs distintos de terceiros | Só a unicidade dos números deixa ambas passarem. Uma fonte confiável que ateste a relação entre pessoa e CPF reduz esse risco |
| Duas pessoas usam a mesma sessão ou credencial | O par permanece igual. Reautenticação em operação crítica reduz o risco de uso indevido, sem garantir exclusividade física contínua |
| Produto sem CPF, dois sujeitos diferentes | Há unicidade de conta no emissor. Não há evidência de quantas pessoas físicas estão envolvidas |

A propriedade demonstrável sem verificação externa é **um CPF declarado por titular e um titular por CPF no escopo**. Para sustentar a afirmação sobre pessoa física, vincular o CPF a uma identidade verificada na entrada ou recuperação e proteger o acesso posterior. Não é necessário consultar o CPF a cada compra. A publicação do hash não reforça a unicidade. A exposição de um hash isolado em uma lista pública continua permitindo associação por quem conhece o CPF. Um comprovante privado assinado é uma opção de transporte da associação, independente da regra de cadastro.

A análise abaixo documenta a avaliação inicial e alternativas de privacidade e custo. A alternativa de HMAC privado não reproduz o cálculo público solicitado. Nenhuma alternativa substitui automaticamente o par especificado nos adendos. A API v1, o RCF e a aplicação permanecem inalterados. O próximo passo de especificação é definir a origem de confiança do vínculo e confirmar o mapeamento de `idPessoa` e o escopo da unicidade.

## Análise inicial e alternativas

Recomenda-se separar três perguntas. A sessão identifica uma conta. A verificação de titularidade liga uma pessoa ao documento apresentado. A concessão determina quais recursos essa conta usa agora. Uma política de unicidade controla quantos titulares internos podem estar ligados ao mesmo documento em um produto. A autenticação de uma conta, por si só, não assegura que sempre a opere a mesma pessoa.

**Exemplo decisivo.** Se alguém souber o CPF de outra pessoa, o contrato público proposto lhe daria a mesma consulta de plano e vigência oferecida ao titular. O custo de uma conferência legítima também seria o custo dessa consulta. Se o primeiro cadastro bastar para reservar o CPF, a pessoa errada ainda conseguiria impedir o cadastro legítimo. Nenhum dos dois problemas exige calcular uma tabela completa.

### Vínculo opcional por produto

- Política versionada desligada por padrão. Desligada, omitir coleta e preservar o fluxo atual. Ligada, explicar o motivo antes do cadastro no produto, assegurar sessão autenticada e vinculação verificada antes de concluir o registro ou contratar. Limitar o bloqueio ao produto afetado. Prever transição para contratos vigentes, recuperação e contestação sem perda automática de direitos. Não presumir que o pagador, o doador e o beneficiário sejam a mesma pessoa.
- Conferir sintaxe, zeros iniciais e dígitos verificadores nos dois ambientes para evitar erro de digitação. Atestar a titularidade por uma fonte autorizada que vincule o documento à pessoa autenticada, com emissor, destino, prazo e proteção contra repetição. Sem fonte homologada, não afirmar unicidade de pessoa. A [verificação de identidade do NIST](https://pages.nist.gov/800-63-4/sp800-63a.html#identity-verification) distingue validação da evidência e confirmação de quem a apresenta.
- Preferir referência estável e exclusiva por produto, emitida pela fonte verificadora, se esta garantir a equivalência necessária. Caso o CPF seja indispensável, tratar os 11 dígitos transitoriamente no ambiente protegido e calcular um índice privado por HMAC-SHA-256 com chave protegida e escopo inequívoco de ambiente e produto. Sem CPF bruto no D1, em logs, URL, telemetria ou publicação. Separar chave de indexação e chave de assinatura. [Web Crypto nos Workers](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/).
- Se a regra escolhida for um titular por CPF no produto, gravar o vínculo em transação com unicidade também no sentido inverso. Repetição pelo mesmo titular é idempotente. Colisão entre titulares abre recuperação privada sem revelar dados ou fundir contas. Aplicar I2 à vinculação de outros acessos. Planos e renovações continuam independentes. Testar concorrência e rotação da chave sem abrir uma segunda vaga. Sem o CPF armazenado, a troca do segredo exige estratégia de reverificação ou referência estável do verificador. Trocar apenas a versão do índice não migra vínculos.

### Limites do identificador público

O conjunto de sais com seleção pública determinística associa um sal a cada entrada. Não há fundamento para aplicar o fator Y à garantia de privacidade. Um *pepper* precisa permanecer secreto, como explica a [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#peppering). Distribuí-lo no JavaScript eliminaria essa propriedade. Um salt aleatório pode ser público, mas o consumidor precisaria obtê-lo para fazer a comparação. Aumentar o custo da função não estabelece autorização.

A estimativa de 1,3 a 2,1 anos não foi validada e não serve como critério de aceite. A proposta reserva 64 MiB só para o Argon2id. O [Workers Free](https://developers.cloudflare.com/workers/platform/limits/) documenta 10 ms de CPU por requisição HTTP e 128 MB de memória por isolado. Não há medição que comprove adequação dessa cascata ao Worker ou a celulares. A alternativa dispensa esse trabalho no caminho de consulta.

O CPF é dado pessoal e, isoladamente, não integra o rol de dados sensíveis. Associá-lo a determinado serviço ou apoio pode revelar informação sensível. Tratar o identificador reproduzível como dado pessoal, sem presumir anonimização. Antes de ativar a coleta, justificar finalidade, necessidade, base legal, transparência, retenção, exclusão e exercício de direitos. Avaliar divulgação separadamente da contratação. Uma cópia pública pode persistir depois da retirada do arquivo. Ver [ANPD](https://www.gov.br/anpd/pt-br/acesso-a-informacao/perguntas-frequentes) e [LGPD, arts. 5º a 7º, 11, 12, 18 e 46](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm).

### Leitura distribuída e custo

No [Caminus](https://github.com/CaminusURI/Caminus/blob/main/README.md) (blob 8e8f983), o código seleciona um arquivo compartilhado ou um destino individual. Essa organização atende dados públicos. Copiar um arquivo compartilhado com direitos de vários titulares ampliaria o alcance da consulta. Para o catálogo, começar com um JSON por produto e versão e só dividir arquivos após medir tamanho e frequência de mudanças.

| Operação | Proposta e efeito esperado |
| --- | --- |
| Abrir catálogo anônimo | Publicar somente ofertas gerais, condições, início, retirada e revisão por ambiente e produto. Um GET direto ao arquivo conhecido dispensa execução do Worker e acesso ao D1. Um manifesto separado acrescenta uma leitura estática quando necessário. |
| Registrar, contratar ou confirmar apoio | Aproveitar o fluxo autenticado para validar vínculo, elegibilidade, preço e versão. Manter no Worker e D1 o registro privado e os eventos idempotentes. Confirmação do provedor efetiva a concessão. Apoio sem benefício não gera direito. |
| Mostrar direitos já confirmados | Para produtos que admitam atraso, avaliar comprovante assinado entregue no próprio retorno privado autorizado após confirmação. Com a prova e a chave válidas em memória, a verificação local acrescenta zero chamadas. Confirmação assíncrona exige uma entrega posterior autenticada. |
| Trocar conta, renovar a prova ou detectar inconsistência | Descartar a prova ao sair ou trocar de titular. Reconsultar o serviço privado quando necessário, sem sondagem contínua. Cancelamento, estorno e revogação recalculam apenas as origens atingidas. |
| Resolver uso pago do Livra.me | Manter consulta online nova antes de cada resolução e revalidar se vencer durante a operação. Offline não libera uso pago. O atraso total de detecção, publicação, cache e validade residual tem de caber nos 300 s de L4 e AR9. |

O [Worker](../../../../src/worker/index.ts#L55) já lê a configuração antes do roteamento. A [consulta](../../../../src/worker/http/consultas.ts#L49) lê revisão e concessões em lote para direitos e seleciona ofertas no D1 para planos. O retorno de direitos já restringe a validade pela sessão, pela configuração e pela próxima mudança de vigência. O [SDK](../../../../src/sdk/index.ts#L127) usa `no-store`. Preservar a API v1 e [HTTP1, HTTP8 e SDK1](../../../../_RCF/consumo.md). Um arquivo público versionado teria distribuição própria, fora das respostas privadas. Revalidar preços no checkout mesmo com catálogo desatualizado. Publicar primeiro os arquivos completos, depois a referência à revisão. Se uma publicação falhar, conservar a versão íntegra anterior dentro da validade e repetir a partir do estado confirmado.

A [Cloudflare](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) distingue entrega direta de arquivos de execução do Worker. O [wrangler de teste](../../../../wrangler.jsonc) não declara essa rota estática. A economia depende da configuração de entrega e do custo de publicação. Exemplo hipotético com 10 mil aberturas anônimas de uma página de planos, sem repetição nem preflight. Migrar todas para um arquivo direto evitaria 10 mil chamadas ao Worker e as consultas correspondentes ao produto e às ofertas. Continuariam até 10 mil GETs estáticos. Medir invocações por rota, CPU, bytes, atraso de atualização e [linhas lidas e escritas no D1](https://developers.cloudflare.com/d1/platform/pricing/) inclusive índices. Um lote de SQL não equivale a uma linha lida.

### Validação local e falhas

Para produtos compatíveis, avaliar [JWS assimétrico](https://www.rfc-editor.org/rfc/rfc7515.html) com chave privada no emissor, chaves públicas autenticadas e verificação no navegador e no servidor. Assinatura comprova origem e integridade, sem ocultar o conteúdo. Entregar o comprovante apenas ao titular. Restringir algoritmo, tipo, emissor, público, ambiente, produto, titular opaco vinculado à sessão, recurso, revisão e vigência conforme a [RFC 8725](https://www.rfc-editor.org/rfc/rfc8725.html). Não aceitar como prova uma simples indicação de sucesso da interface. Serviço que entrega recurso protegido confere a prova por conta própria.

- Rejeitar troca de titular ou produto, assinatura inválida, chave desconhecida, revisão anterior à conhecida, tempo incerto e instante igual ou posterior ao menor fim entre concessão e comprovante. Não ultrapassar o próximo evento que altere a decisão.
- Uma prova ainda válida não informa sozinha que houve estorno. Delimitar a tolerância por produto antes da emissão. Se necessário, um manifesto público assinado com revisão mínima global por produto, emissão e vencimento invalida provas anteriores sem listar pessoas. Cada alteração desse piso força reemissão para todos os afetados pelo escopo. Medir o pico de consultas antes de escolher essa opção. Manifesto vencido ou ausente além da tolerância exige nova confirmação privada ou estado de direito não confirmado.
- Ensaiar pagamento duplicado, evento fora de ordem, falha de publicação, estorno com bônus coexistente, revogação imediatamente após emissão, relógio alterado e falta de rede. Confrontar a resposta do SDK e do servidor com o mesmo estado de referência. Testar que catálogo, manifesto, logs e erros não permitem localizar o plano de um terceiro pelo CPF.

### Resultado e retomada

Análise documental do RCF, [OpenAPI](../../../../contratos/http/v1/openapi.json#L13) com identidade global e exceção para planos, código, migrações e fontes primárias. Sem benchmark, homologação de identidade, teste de carga ou publicação. Registro via `agent:state request` após o Windows bloquear a criação do vínculo no sandbox. Verificação por `agent:state feature FT-009`, hash da fonte, conferência de links, `agent:handoff` e revisão do diff. Os adaptadores de escrita Git desta versão só sinalizam capacidade degradada. Registro local pelo Git, sem envio remoto.

Os adendos substituem a pergunta inicial sobre consulta pelo CPF isolado. Preservar I2, I4, D1–D3 e a tolerância de revogação de cada produto. Uma eventual mudança de contrato requer frentes normativa e técnica distintas.
