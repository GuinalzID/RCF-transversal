# GuinalzID · identidade federada, assinaturas e integração

**Escopo.** Esta é a base de decisão para migração e evolução. O [inventário de preservação](PRESERVACAO.md) fixa o ponto de partida e o estado das entregas. Um requisito futuro não habilita uma modalidade, troca um emissor ou atesta homologação.

## 1. Arquitetura e fronteiras

Manter uma organização e quatro repositórios. O nome GuinalzID e os endereços abaixo substituem os nomes exploratórios JCEM Nexo, Nexo ID e Conta JCEM. Atender produtos próprios ou de terceiros geridos pelo mantenedor, com separação por responsável, ambiente, produto, marca, origens, consentimento e recebedor. Não abrir cadastro autônomo de clientes externos.

```mermaid
flowchart TB
    L["Livra.me"] --> S
    U["Lucro de Bordo"] --> S
    P["Outro produto gerido"] --> S
    subgraph G["GuinalzID"]
      R["RCF-transversal · contratos e evidências"]
      S["ServiceProvider · SDK no navegador"]
      C["Conta · conta.id.guinalz.com"]
      A["Assinaturas · assinaturas.id.guinalz.com"]
      E["Arquivos públicos versionados"]
      R -.-> S
      R -.-> C
      R -.-> A
      S -->|Login OIDC| C
      S -->|Direitos e portal| A
      S --> E
      C --> DC[("D1 de identidade")]
      A --> DA[("D1 comercial")]
      A -.->|Emissor, chaves e revogação| C
    end
    C --> I["Google, Microsoft e outros IdPs homologados"]
    A --> M["Provedor de pagamento"]
```

- **[RCF-transversal](https://github.com/GuinalzID/RCF-transversal)** guarda o acervo inicial, decisões comuns, perfis, esquemas de interoperabilidade, versões, matriz de equivalência e evidências. Identificar um único mantenedor de cada contrato. Referenciar as implementações adotadas pelo commit e evitar evoluir uma segunda cópia no acervo.
- **[Conta](https://github.com/GuinalzID/conta)** confirma quem entrou, por qual provedor, em qual sessão e para qual cliente. Interface, federação, persistência de vínculos, revogação e emissão OIDC ficam no produto de identidade. Preservar sua visibilidade privada.
- **[Assinaturas](https://github.com/GuinalzID/assinaturas)** determina qual recurso está liberado, por quê e até quando. Centralizar portal público, área do titular, administração separada, transações, comprovações e conciliação.
- **[ServiceProvider](https://github.com/GuinalzID/ServiceProvider)** é a única dependência de integração pretendida para o consumidor. Funciona no cliente e coordena a comunicação direta com as duas autoridades. Evitar um proxy a cada leitura.

**UI e motor.** Em Conta e Assinaturas manter um repositório por produto. Separar UI, domínio, operações privadas e persistência por módulos, contratos, testes, builds, artefatos e permissões de implantação. Verificar que o pacote do navegador não carrega segredos, chaves privadas, dependências administrativas ou trechos do Worker. A divisão física agora duplicaria sincronização, documentação e validação de contratos que evoluem juntos. Reavaliar se houver equipes ou permissões de código distintas, reuso autônomo do motor ou ciclos de lançamento incompatíveis, com evidências de custo. A experiência dos motores de cálculo não obriga a mesma separação nestes serviços.

## 2. Conta e federação

Manter uma conta interna opaca e estável sem senha própria. Autenticação primária, senha, recuperação de senha e fatores do provedor pertencem aos IdPs externos. GuinalzID responde por seus vínculos, consentimentos, sessões, acesso de recuperação, chaves, incidentes e revogação. Não implementar autenticação local de contingência. Orientar o titular a vincular outra identidade verificada, vedar remoção do último acesso utilizável e tratar perda total por processo documentado, sem transferir direitos por inferência.

```mermaid
sequenceDiagram
    actor U as Titular
    participant P as Produto e ServiceProvider
    participant C as Conta
    participant I as IdP externo
    participant A as Assinaturas
    U->>P: Escolher entrada ou recurso protegido
    P->>C: Autorização por código com PKCE
    alt Sessão elegível, política e consentimento vigentes
      C->>C: Validar sessão e cliente
    else Entrada ou reautenticação necessária
      C->>U: Mostrar provedores permitidos para o produto
      U->>I: Autenticar no provedor
      I->>C: Retornar autorização externa
      C->>C: Validar resposta e resolver usuário
    end
    C-->>P: Código único para o retorno cadastrado
    P->>C: Trocar código com verificador
    C-->>P: Identidade do cliente e acesso com destino específico
    P->>A: Solicitar decisão com token de acesso da API
    A-->>P: Direitos, revisão e prazo ou falha explícita
```

1. Preferir federação direta com Google e Microsoft. Firebase é adaptador legado de transição ou alternativa avaliada por evidência. Não impor um projeto Firebase por novo consumidor. Qualificar cada IdP e ambiente antes de habilitar. Verificar tipos de conta e emissores Microsoft, regras de marca, escopos mínimos e retornos dos provedores.
2. Usar bibliotecas mantidas. Avaliar [Better Auth no Workers](https://better-auth.com/docs/guides/cloudflare), [D1](https://better-auth.com/blog/1-5) e [OAuth Provider](https://better-auth.com/docs/plugins/oauth-provider) em prova isolada. Medir efetivamente CPU e escritas, concorrência, uso único de código, expiração, rotação, consentimento e logout. Verificar lacunas de interoperabilidade. A escolha da biblioteca está pendente.
3. Modelar identidade externa pelo par emissor e sujeito validado (`iss`, `sub`). Exigir sessão atual, intenção explícita, prova recente das duas contas e desafio curto de uso único. Rejeitar associação ocupada. Desativar [união implícita por e-mail](https://better-auth.com/docs/concepts/users-accounts). Não associar por nome, e-mail, CPF, endereço de retorno ou ID declarado pelo cliente. Isolar sujeitos por cliente ou setor quando aplicável. Registrar mapeamento privado e reversível na transição de UID legado. Recuperar o mesmo titular e seus direitos em outro dispositivo sem mesclar dados locais.
4. Definir emissor HTTPS estável no domínio de Conta. Publicar descoberta, autorização, troca, chaves públicas, UserInfo, revogação e encerramento com contratos e testes. Clientes públicos usam Authorization Code e PKCE S256, retorno exato, transação única, correlação de estado e nonce. Sem segredo no aplicativo. Controlar a sessão central com cookie seguro de primeira parte, sem compartilhá-lo entre domínios. SSO por redirecionamento só se a forma de autenticação realmente usada satisfizer o cliente de destino.
5. ID token identifica o usuário perante o cliente. Para Assinaturas emitir token de acesso com destinatário, escopos e cliente adequados. Validar assinatura, emissor, audiência, validade, sessão, ambiente, produto, titular, perfil e revogação no serviço. Separar privilégios de aplicativo, portal e operador. Não confiar em papel fornecido pelo navegador. Não enviar tokens, UID, CPF ou dados financeiros em URLs, logs ou telemetria. Guardar segredos no serviço protegido, manter rotação e resposta a comprometimento.
6. Invalidar material privado, provas e requisições em voo ao sair, trocar de conta ou perder o vínculo. Limpar telas e invalidar outras abas conforme o escopo. Distinguir encerrar a sessão do app, encerrar SSO, limpar dados locais, desvincular um IdP, excluir conta e cancelar contrato. Documentar os efeitos quando o IdP externo ainda tem sessão válida. Oferecer reautenticação em ações críticas e evitar recuperação insegura por suporte.

Referências para os ensaios de interoperabilidade: [NIST SP 800-63C](https://pages.nist.gov/800-63-4/sp800-63c.html), [OpenID Connect Core](https://openid.net/specs/openid-connect-core-1_0.html), [Discovery](https://openid.net/specs/openid-connect-discovery-1_0.html), [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html), [RFC 9068](https://www.rfc-editor.org/rfc/rfc9068.html) e [testes da OpenID Foundation](https://openid.net/certification/).

## 3. Assinaturas e reciprocidade

Partir do [RCF comercial](acervo/assinaturas-api/RCF.md), inclusive anexos, restrições e ensaios. Transportar o contrato v1, configuração e catálogo 1.0/1.1, validadores, perfis, revisões, paginação, idempotência, migrações, cópia de segurança, restauração, auditoria preventiva, site, portais e acessibilidade. Preservar a leitura v1 de Livra.me com `assinatura` e `bonus` independentes durante a transição a recursos. Adicionar o novo emissor por contrato versionado, ambientes separados e janela de compatibilidade delimitada. A identidade validada não comprova pagamento.

```mermaid
sequenceDiagram
    actor T as Titular
    participant P as Produto
    participant A as Portal e API de Assinaturas
    participant M as Mercado Pago
    participant D as D1 comercial
    T->>P: Escolher plano ou apoio
    P->>A: Abrir portal por ação explícita
    A->>A: Validar sessão, vínculo, oferta e beneficiário
    T->>A: Confirmar valor, modalidade e condições
    A->>D: Registrar intenção idempotente
    A->>M: Criar checkout hospedado
    M-->>T: Retorno pode anteceder a confirmação
    M->>A: Notificar evento
    A->>M: Validar e consultar estado oficial
    alt Confirmado
      A->>D: Aplicar uma vez o efeito contratado e revisar direitos
    else Dúvida ou falha
      A->>D: Preservar pendência para conciliação
    end
    P->>A: Consultar direito após retorno
    A-->>P: Decisão confirmada ou estado inconclusivo
```

- Gratuidade, doação sem benefício, contribuição avulsa com reciprocidade expressamente escolhida, assinatura por período e prova não financeira são modalidades distintas. Nada pré-selecionado na contribuição. Faixas de piso inclusivo e teto exclusivo, confirmação ao mudar de faixa, dispensa de contrapartida em qualquer valor elegível. Sem conversão automática em assinatura. Condicionar lançamentos à análise jurídica, fiscal, de plataforma e de provedor do responsável e canal. Oferta condicionada a pagamento requer as salvaguardas comerciais previstas.
- Checkout Pro de teste, web Brasil, BRL, Pix e cartão quando elegíveis por tarifa. Valor em unidades menores, regra de cotação e calendário verificados pelo servidor. Renovação manual mensal ou anual. Não anunciar recorrência automática. Não armazenar cartões. Validar beneficiário, ambiente, moeda, intenção, valor e situação efetiva. Recebimento de aviso, retorno do checkout ou recibo isolado não concedem direitos.
- Processar repetição, atraso, ordem invertida, falha parcial, contestação e estorno. Registrar evento e efeito únicos com revisão coerente, compensação auditável, retomada e conciliação. Preservar as origens independentes de benefício. Não cancelar pelo logout. Não considerar ausência de resposta como inadimplência.
- Identificação híbrida preserva `idPessoa` estável no produto e `idAutenticacao` com tipo e emissor da associação. Perfil CPF apenas sintético em teste. Não aceitar documento ou hash do cliente como identidade. Uma eventual exigência de CPF requer fonte privada homologada, finalidade, custo e retenção aprovados. Não publicar cadastros nem hashes pessoais.
- Indicação permanece isolada e inativa até decisão e comprovação legítima. Não conceder por clique, compartilhamento intentado, captura de tela, simulação local ou callback. Campanhas e ações externas exigem verificador homologado e prevenção de reuso.

## 4. Integração dos consumidores

O primeiro consumidor é o Livra.me. O segundo, Lucro de Bordo, testa a portabilidade entre Preact e React. Manter motores e documentos privados locais. A API do ServiceProvider deve atender também JS sem framework e separar identidade, funções comerciais e componentes visuais opcionais por importação sob demanda. Preservar o modo público sem SDK externo de autenticação no carregamento inicial.

O operador cadastra identificador, nome, ambiente, responsável, origens, URLs de retorno, marca, IdPs, modalidades e política de permanência. O gestor comercial associa recebedor, recursos, planos, faixas, canais e vigências. O consumidor configura a referência pública e mapeia suas ações aos recursos. Prover esquema, defaults seguros, inicialização, diagnóstico e validação de compatibilidade. Não duplicar tarifas, preços executáveis ou segredos no app. Comprovar cadastro de terceiro produto fictício sem alterar o núcleo.

O SDK inicia e conclui entrada, observa a sessão, troca de conta, gerencia saída, consulta ofertas e direitos, abre portal e prepara uma operação local com confirmação antes de exibir. Nunca transmitir o cálculo ao serviço. Respeitar sinal de cancelamento, timeout, tamanho, versão, correlação por tentativa e ordem das revisões. Repetir apenas leitura idempotente em falha transitória e dentro de limite. Mutações exigem ação expressa e chave estável por intenção. A interface deve explicar falha, permitir nova tentativa e manter leitura gratuita disponível conforme a modalidade.

- **Livra.me.** A versão aberta e os mecanismos que a protegem continuam ativos. Na modalidade autenticada preservar janelas móveis simultâneas de 3 cálculos por hora e 7 por 24 h, por identidade, instalação e origem. Débito atômico uma vez por resolução elegível. Bônus de 240 h só mediante prova homologada com desafio único de 30 minutos. Cada resolução paga exige validação online a cada nova resolução e antes da entrega se vencer em voo, sem novo cálculo, débito ou concessão dupla. Prazo máximo de revogação de 300 s no perfil, meta de 32 KiB, limite de 64 KiB e 10 s por consulta. Manter oferta mensal/anual de referência USD 2/12 como decisão do perfil sujeita às condições de câmbio. Apoio financeiro segue bloqueado para `livrame`. Manter o [bloqueio de distribuição aberta](acervo/livra-web/scripts/distribuicao.mjs) até homologar outro perfil. No aplicativo instalado usar navegador de sistema ou integração nativa homologada.
- **Lucro de Bordo.** Conservar o aviso essencial, o modo gratuito e a FT-053. Sessão por aba, permanência opcional de até 30 dias em aparelho pessoal, retomada condicionada à identidade, consentimento e prazo. Isolar o acervo local anterior e as chaves por usuário e origem. Sem migração silenciosa de documentos. Testar recusa de armazenamento, troca de aba, saída com falha, reabertura, mudança de identidade e eliminação de dados da tela. Não introduzir exigência de pagamento ou nova franquia por inferência.
- **Limite de confiança.** O controle de execução no dispositivo orienta o uso normal. Não prometer proteção integral de funções já entregues ao navegador ou cota global baseada no armazenamento local. Uma operação remota protegida requer validação própria pelo serviço que a executa.

## 5. Economia e distribuição estática

```mermaid
flowchart TD
    Q["Pedido do produto"] --> K{"Qual informação?"}
    K -->|Cálculo gratuito aberto| L["Processar no dispositivo"]
    K -->|Dados públicos| E["Buscar arquivo por produto e revisão"]
    E --> V["Checar manifesto, integridade e validade"]
    K -->|Direito privado| M{"Perfil e prova temporária válidos?"}
    M -->|Leitura autorizada| T["Validar prova em memória e reconferir na entrega"]
    M -->|Nova operação online ou dúvida| A["API privada e estado vigente"]
    A --> B{"Direito confirmado?"}
    B -->|Sim| R["Entregar nos limites da decisão"]
    B -->|Inconclusivo| X["Reter parte protegida e oferecer nova tentativa"]
```

1. Processar localmente simulações e experiência gratuita. Servir telas, marca, configuração pública, catálogo e chaves diretamente como arquivos estáticos. Adotar a localização determinística estudada no [Caminus](https://github.com/CaminusURI/Caminus/blob/main/_i.caminus/docs/tecnica/banco-distribuido.md) quando o volume justificar agrupamentos. O perfil p1l1 local distribui por 256 grupos, um GET por código e escolha da representação menor. Para poucos produtos começar com um diretório por produto. Não impor os 256 grupos nem a promessa de um GET à validação do manifesto comercial.
2. Publicar por ambiente e revisão imutável. Verificar artefatos e publicar o manifesto assinado por último. Distribuir raiz confiável por via independente, sobrepor chaves durante a rotação e impedir regressão de revisão. Em falha parcial manter a última revisão completa ainda válida ou indicar indisponibilidade. Não colocar identificadores individuais, assinantes, doações, contratos ou comprovantes na árvore pública. Revalidar ofertas no servidor antes de cobrar.
3. [Consulta híbrida](acervo/assinaturas-api/_RCF/consulta-hibrida.md). Uma validação de sessão em `/resumo`, paginação se preciso. `/direitos` para o contrato online. `/comprovante` para a capacidade híbrida homologada. Reutilizar somente leituras autorizadas, na memória da mesma sessão, com identificação independente, recurso, ambiente, produto e revisões coerentes. Validade de 1 a 300 s sujeita ao vencimento mais próximo e à condição atraso máximo + validade ≤ limite de revogação. Invalidar ao conhecer mudança, estorno, perda de confiança ou sessão. Sem ativação paga offline.
4. Evitar consultas periódicas, renovações simultâneas por aba e escrita por leitura. Renovar sob demanda. Agrupar solicitações equivalentes quando o perfil permitir. Manter autenticação e verificação de origem em toda chamada protegida. O [Worker legado](acervo/assinaturas-api/src/worker/index.ts) lê a configuração antes de OPTIONS. Medir cache de preflight por origem e recurso e configuração confiável disponível sem D1 antes de alterar esse fluxo. Limitar abuso cedo e impedir recursão de tentativas.
5. Workers e D1 gratuitos, sem VPS, serviço pago obrigatório ou upgrade automático. Aferir limites vigentes da conta e dos provedores. Referências de planejamento: 100 mil requisições/dia e 10 ms de CPU por requisição HTTP, 5 milhões de linhas lidas e 100 mil escritas/dia, 500 MB por banco gratuito e 5 GB no conjunto. Incluir índices, ativos, tentativas, tarefas, outros serviços e ambientes. [Workers](https://developers.cloudflare.com/workers/platform/limits/) · [Ativos estáticos](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) · [D1](https://developers.cloudflare.com/d1/platform/pricing/) · [Limites D1](https://developers.cloudflare.com/d1/platform/limits/).
6. Hipótese reproduzível do estudo, sem extrapolar para produção: 40 mil GETs públicos, 5 mil logins a 6 chamadas, 12 mil consultas com um OPTIONS por consulta e 10 mil outras requisições somam 104 mil/dia. Servir o catálogo estaticamente e reduzir a incidência de OPTIONS a 25% levaria a 55 mil. Não somar economias já obtidas na base real. Medir por rota CPU, erros, bytes, subrequisições, linhas, gravações e armazenamento em picos e falhas. Reservar margem para pagamentos, webhooks e conciliação. Reduzir relatórios antes de comprometer operações essenciais. Ao esgotar cotas, preservar o modo local permitido e manter pendências sem falsa confirmação.

## 6. Ordem de adoção e retorno

1. Verificar o acervo e atualizar deltas conforme [preservação](PRESERVACAO.md). Classificar cada ativo por destino, responsável, prazo, autoridade, adaptação e teste. Manter as versões de origem utilizáveis durante a transição.
2. Aprovar os contratos comuns de identidade, API e SDK. Ensaiar Conta em dois domínios independentes com federação, admissibilidade de IdP por produto, vínculo, SSO, revogação, perda de conta e concorrência. Registrar limites técnicos reais. Preservar a função do controle descrito como três projetos Firebase no legado mediante isolamento equivalente e demonstrado dos perfis.
3. Portar a base comercial existente para Assinaturas e sua integração de consumo para ServiceProvider. Verificar migração e restauração D1, paridade de contratos e telas, falhas de rede, estorno, reprocessamento, saída, conta alterada, expiração exata, publicação parcial, rotação, inacessibilidade do IdP e isolamento de produtos e recebedores. Executar as suítes históricas em ambiente isolado, atualizar artefatos com versões inequívocas e documentar diferenças.
4. Integrar consumidores somente após testes de equivalência e validação funcional e visual. Medir tempo, intervenções manuais, consumo de IA quando disponível e regressões. A estimativa exploratória de 100 para 20 unidades por integração e investimento de 250 teria retorno no quarto produto. É hipótese de esforço, sem garantia de economia. Registrar resultados reais em separado.
5. Inventariar `assinaturas.jcem.pro` e `assinatura.jcem.pro`, este último encontrado no [produto](acervo/livra-web/config/produto.json). Migrar para `assinaturas.id.guinalz.com`. Definir explicitamente a origem HTTPS da API distinta do portal exigida pelo Livra.me antes de atualizar o cliente. Conferir DNS, TLS, CSP, CORS, retornos OAuth, chaves, remetentes, documentação, distribuição, auditoria e notificações de pagamento. Não redirecionar chamadas autenticadas nem encaminhar credenciais.
6. Ensaiar em paralelo sem duplicar cobrança ou concessão. Comparar decisões e conciliar saldos, vínculos, contratos, eventos pendentes e revisões. Registrar ponto de retorno, backup restaurável, versões e tempo de reversão. Em divergência, interromper a promoção, manter o serviço anterior e reconciliar eventos já aceitos. Desativar endereços e arquivar o repositório de origem somente com equivalência, aceite e alternativa de recuperação comprovados. Não apagar histórico.
7. Exigir em cada issue, TODO e entrega documentação Mermaid versionada de contexto, sequência de autenticação, vínculo, saída, renovação, contratação, apoio, revogação, falhas e transição afetados. Incluir texto equivalente, guia humano e para agentes, exemplos mínimos, checklist, versões e teste de links e renderização. Cada evidência deve indicar ambiente e revisão sem dados pessoais, segredos ou credenciais.

## 7. Contratos de adoção

O [perfil de transição 1](_RCF/transicao.md) delimita o ensaio antes da substituição de emissores. A [decisão de espelhamento](_RCF/espelhamento.md) é independente dos quatro produtos. O repositório de infraestrutura não recebe dados de identidade nem transações dos consumidores.
