## Resultado esperado

NOTA: Todos os rfepositórios da organização `https://github.com/GuinalzID` DEVERÃO utilizar/instalar a governança `https://github.com/Axiotrel/governance`.

Permitir que um site estático gerido pelo mantenedor adote login federado, doações e assinaturas com **uma biblioteca, uma configuração e um mapeamento de recursos**. A pessoa entra na Conta, paga ou apoia no portal de Assinaturas e usa os benefícios no produto. Simulações e documentos permanecem no dispositivo.

Esta issue coordena a migração. **O acervo já foi preservado em uma branch de revisão. A adoção das implementações, a homologação e a troca dos domínios continuam abertas.** Os nomes exploratórios Nexo, JCEM Nexo e Conta JCEM cedem lugar a GuinalzID.

[RCF transversal](https://github.com/GuinalzID/RCF-transversal/blob/2d59861006a0278172a078b68e8c76e3ceef94b5/RCF.md) · [Mapa de evidências e pendências](https://github.com/GuinalzID/RCF-transversal/blob/2d59861006a0278172a078b68e8c76e3ceef94b5/PRESERVACAO.md) · [Inventário SHA-256](https://github.com/GuinalzID/RCF-transversal/blob/2d59861006a0278172a078b68e8c76e3ceef94b5/inventario.json) · [Verificador](https://github.com/GuinalzID/RCF-transversal/blob/2d59861006a0278172a078b68e8c76e3ceef94b5/verificar.py)

### Mandato e limites

A autorização expressa abrange os repositórios da [organização GuinalzID](https://github.com/GuinalzID), a migração integral de [jcempro/assinaturas-api](https://github.com/jcempro/assinaturas-api) e a extração **não destrutiva** do escopo comum de [livra-me](https://github.com/livra-me) e [LucroDeBordo](https://github.com/LucroDeBordo). É restrita a esta finalidade. Preservar tarefas concluídas, em curso, planejadas e pendentes de aceite. Nenhum consumidor pode perder funcionalidades, dados, contratos, experiência, licença, testes ou trabalho concorrente. A única origem destinada à desativação é o gestor antigo, depois da transição comprovada.

## 1. Organização e decisão sobre UI e motor

```mermaid
flowchart TB
    L["Livra.me · Preact"] --> S
    U["Lucro de Bordo · React"] --> S
    T["Outros produtos geridos"] --> S
    subgraph G["GuinalzID"]
      R["RCF-transversal · decisões e evidências"]
      S["ServiceProvider · biblioteca do consumidor"]
      C["Conta · UI e Worker de identidade"]
      A["Assinaturas · portal, administração e Worker"]
      E["Catálogo, marca e chaves públicas"]
      R -.-> S
      R -.-> C
      R -.-> A
      S -->|OIDC| C
      S -->|Consulta e portal| A
      S --> E
      A -.->|Confiança e revogação| C
      C --> DC[("D1 de identidade")]
      A --> DA[("D1 comercial")]
    end
    C --> I["Google, Microsoft e outros IdPs"]
    A --> M["Mercado Pago"]
```

| Repositório | Responsabilidade e fronteira |
| --- | --- |
| [RCF-transversal](https://github.com/GuinalzID/RCF-transversal) | Autoridade dos contratos comuns, migração, compatibilidade, mapa de requisitos, diagramas e acervo histórico. Manter uma fonte ativa por responsabilidade. |
| [conta](https://github.com/GuinalzID/conta) | `conta.id.guinalz.com`. IdP pleno perante os consumidores, federado exclusivamente a terceiros na autenticação primária. Manter o conteúdo privado sob a visibilidade de origem. |
| [assinaturas](https://github.com/GuinalzID/assinaturas) | `assinaturas.id.guinalz.com`. Autoridade sobre planos, apoios, elegibilidade, contratos, cobranças, eventos e direitos. |
| [ServiceProvider](https://github.com/GuinalzID/ServiceProvider) | Biblioteca importável, independente de framework, coordenando sessão e SDK comercial. Componentes visuais opcionais. O app pode delegar toda a tela de entrada e consultar diretamente a API pelo SDK. |

**A migração conserva quatro repositórios.** Manter UI e motor de cada serviço juntos, com módulos, contratos, permissões, testes, builds e implantação independentes. O pacote público não pode incluir motor privado, credenciais ou operações administrativas. Um repositório por produto facilita mudanças atômicas de UI e contrato e reduz sincronizações, pipelines e retrabalho de IA. Os motores matemáticos têm outra necessidade de distribuição. Reavaliar os dois repositórios adicionais autorizados se houver acesso ao código incompatível, ciclo de release independente ou segundo consumidor real do motor.

## 2. Acervo que deve ser usado antes de reconstruir qualquer parte

[Transferência 19f0099](https://github.com/GuinalzID/RCF-transversal/commit/19f00997e0e162457a54fc1f3995ccb4bebfb23c) · 665 arquivos inventariados, com revisão, objeto Git, tamanho e SHA-256. A árvore do legado está intacta sob `acervo/assinaturas-api`, com os 74 commits alcançáveis, inclusive os 30 locais além de `origin/dev`. Os demais recortes preservam arquivos mistos inteiros como evidência. A [matriz](https://github.com/GuinalzID/RCF-transversal/blob/2d59861006a0278172a078b68e8c76e3ceef94b5/PRESERVACAO.md) informa os destinos.

| Origem explícita | Reutilização obrigatória e continuidade |
| --- | --- |
| [jcempro/assinaturas-api](https://github.com/jcempro/assinaturas-api) · `e69e478` | [Árvore integral](https://github.com/GuinalzID/RCF-transversal/tree/2d59861006a0278172a078b68e8c76e3ceef94b5/acervo/assinaturas-api) com 395 arquivos. Transportar RCF, OpenAPI, validadores, SDK, perfis, modelos, D1 0001–0006, Worker, UI, portal, admin, [protótipos Compasso](https://github.com/GuinalzID/RCF-transversal/tree/2d59861006a0278172a078b68e8c76e3ceef94b5/acervo/assinaturas-api/constructor/prototipo), auditorias, testes, recuperação, publicação e histórico de FTs. |
| [livra-me/livra.me](https://github.com/livra-me/livra.me) · `5e1ef80` | [54 arquivos](https://github.com/GuinalzID/RCF-transversal/tree/2d59861006a0278172a078b68e8c76e3ceef94b5/acervo/livra-web), com a revisão quatro commits à frente de `origin/dev`. Extrair revalidação online, invalidação de sessão, exclusão com reautenticação, consentimento, controle de pedidos em voo e testes de direitos. Preservar FT-027 e a evolução FT-034. |
| [livra-me/core](https://github.com/livra-me/core) · `0179bcd` | [89 arquivos](https://github.com/GuinalzID/RCF-transversal/tree/2d59861006a0278172a078b68e8c76e3ceef94b5/acervo/livra-core). Incorporar o [RCF original do gestor](https://github.com/GuinalzID/RCF-transversal/blob/2d59861006a0278172a078b68e8c76e3ceef94b5/acervo/livra-core/docs/gestor/RCF.md), estudos de planos, redes, divulgação, decisões, jornadas e mockups. O motor de cálculo fica na origem. |
| [LucroDeBordo/lucrodebordo](https://github.com/LucroDeBordo/lucrodebordo) · `c4ca7a3` | [53 arquivos](https://github.com/GuinalzID/RCF-transversal/tree/2d59861006a0278172a078b68e8c76e3ceef94b5/acervo/lucro-web). Projeto antes chamado Uber. Reusar entrada, aviso essencial, permanência, isolamento por perfil, falhas de saída, controles entre abas, templates, capturas e scripts. [FT-053](https://github.com/GuinalzID/RCF-transversal/blob/2d59861006a0278172a078b68e8c76e3ceef94b5/acervo/lucro-web/.ia.rules/state/fronts/FT-053.ia) permanece em andamento. |
| [LucroDeBordo/core](https://github.com/LucroDeBordo/core) · `0e71267` | [47 arquivos](https://github.com/GuinalzID/RCF-transversal/tree/2d59861006a0278172a078b68e8c76e3ceef94b5/acervo/lucro-core). Preservar [identidade e restrições do cálculo local](https://github.com/GuinalzID/RCF-transversal/blob/2d59861006a0278172a078b68e8c76e3ceef94b5/acervo/lucro-core/_RCF/identidade.md), FTs 023–034, 052–053 e 063. |

### Evidências e decisões anteriores

- [Assinaturas-API nº 1](https://github.com/jcempro/assinaturas-api/issues/1) permanece aberta na captura. FT-006 analisou as modalidades, FT-007 normatizou APO1–6 e FT-008 teve **aceite da entrega local**. [Nº 2](https://github.com/jcempro/assinaturas-api/issues/2) trata indicação separadamente. Exigir verificação legítima, vínculo, unicidade e prevenção de fraude. Manter inativa até decisão e prova.
- [Livra.me nº 2](https://github.com/livra-me/livra.me/issues/2) foi encerrada com [parecer próprio](https://github.com/GuinalzID/RCF-transversal/blob/2d59861006a0278172a078b68e8c76e3ceef94b5/acervo/livra-web/docs/contribuicoes.md). Preservar as diferenças de cada produto. [Corpos integrais e comentário](https://github.com/GuinalzID/RCF-transversal/tree/2d59861006a0278172a078b68e8c76e3ceef94b5/evidencias/issues).
- [FT-009](https://github.com/GuinalzID/RCF-transversal/blob/2d59861006a0278172a078b68e8c76e3ceef94b5/acervo/assinaturas-api/.ia.rules/state/contexts/FT-009/viabilidade.md) estimou, para dez ofertas no portal, 3 → 1 GET dinâmico e 30 → 6 linhas D1 por abertura. FT-010 recebeu aceite arquitetural. **FT-011 aguarda validação e FT-002 concentra a homologação externa e a distribuição.**
- [Relato da FT-011](https://github.com/GuinalzID/RCF-transversal/blob/2d59861006a0278172a078b68e8c76e3ceef94b5/acervo/assinaturas-api/.ia.rules/state/contexts/FT-010/mestre.md) registra 79 Vitest, 33 Playwright em três navegadores, 116 entradas rastreadas, 19 vinculadas à frente e 30 hashes reproduzidos. Três leituras estáticas sem Worker/D1 e nenhuma nova leitura ao repetir. São resultados históricos de ensaio local. [Capturas e manifestos](https://github.com/GuinalzID/RCF-transversal/tree/2d59861006a0278172a078b68e8c76e3ceef94b5/evidencias/ensaio-local).
- A amostra remota aceita apenas oferta gratuita fictícia. O pacote antigo na raiz de `dist` continha 10 arquivos e só 3 coincidiam com o manifesto. O ensaio mais recente conferiu 16/16 sob a mesma versão `0.1.0-dev.0`. Gerar versões inequívocas, conferir integridade e instalar em consumidor limpo. Resolver titularidade, licença, registro e destino antes de distribuir.

## 3. Conta e ServiceProvider

```mermaid
sequenceDiagram
    actor T as Titular
    participant P as Aplicação com ServiceProvider
    participant C as Conta
    participant I as IdP externo
    participant A as Assinaturas
    T->>P: Entrar ou pedir recurso protegido
    P->>C: Autorização por código com PKCE
    alt SSO válido e permitido para o produto
        C->>C: Conferir sessão, provedor e consentimento
    else Login ou reautenticação
        C->>T: Mostrar provedores autorizados
        T->>I: Autenticar no provedor
        I-->>C: Retorno externo
        C->>C: Validar identidade e localizar ou criar usuário
    end
    C-->>P: Código único para retorno exato
    P->>C: Trocar código com verificador
    C-->>P: Identidade e credencial específica da API
    P->>A: Consultar recurso no produto
    A-->>P: Direito, revisão e prazo ou falha explícita
```

- **Decidido.** Identidade interna estável e opaca, múltiplos logins externos, sem cadastro, banco ou recuperação de senhas próprias. Vinculação explícita com prova recente dos dois acessos e desafio único. Identificar por emissor e sujeito, sem união por e-mail, nome, CPF ou ID do navegador. Tratar perda total de provedores, troca de dispositivo e bloqueio do último método sem transferir compras por inferência.
- **Direção a provar.** Priorizar Google e Microsoft diretamente em Workers + D1. Avaliar [Better Auth](https://better-auth.com/docs/plugins/oauth-provider), [suporte D1](https://better-auth.com/blog/1-5), desativação de [vínculo implícito](https://better-auth.com/docs/concepts/users-accounts), logout, concorrência e custo. Firebase é dependência legada, admissível em transição controlada. A migração exige substituir a verificação Firebase atual com equivalência de isolamento e revogação. A biblioteca e o abandono definitivo do adaptador legado dependem de ensaio.
- Implementar descoberta OIDC, emissão, chaves públicas, UserInfo, revogação, SSO e encerramento. Clientes públicos com PKCE S256, estado, nonce e retorno exato, sem segredos. Distinguir ID token de token de acesso da API. Validar emissor, assinatura, audiência, escopo, validade, cliente, ambiente e produto. Isolar sessões e privilégios de aplicativo, portal e administração. Não carregar dados sensíveis em URL, logs ou telemetria. [OpenID Connect](https://openid.net/specs/openid-connect-core-1_0.html) · [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html) · [RFC 9068](https://www.rfc-editor.org/rfc/rfc9068.html).
- O SDK deve compor o [cliente comercial existente](https://github.com/GuinalzID/RCF-transversal/tree/2d59861006a0278172a078b68e8c76e3ceef94b5/acervo/assinaturas-api/src/sdk) com login, retorno, perfil, observação de sessão, saída, recursos, planos, contribuição e redirecionamento ao portal. Cancelar pedidos antigos ao trocar de titular. Distinguir sair do produto, sair do SSO, apagar dados locais, desvincular, excluir conta e cancelar assinatura.
- Cadastro declarativo por produto e ambiente com nome, marca, domínio, origens, retornos, IdPs, permanência, modalidades e recursos. Planos, tarifas, recebedor, canais e benefícios vêm do gestor. Automatizar validação, diagnóstico e geração de configuração pública. Manter um guia curto para pessoas e agentes. Validar novo produto sem alterar o núcleo, sem Firebase local, callback artesanal ou tela própria de login.

## 4. Assinaturas, apoio e decisão de acesso

```mermaid
flowchart TD
    P["Escolha voluntária no produto"] --> A["Portal autentica e valida oferta e recebedor"]
    A --> I["Intenção única e checkout hospedado"]
    I --> V["Retorno do navegador"] --> Q["Consultar situação"]
    I --> W["Webhook validado e consulta ao provedor"]
    W --> D{"Confirmação suficiente?"}
    D -->|Não| R["Pendência e conciliação"]
    D -->|Sim| E{"Modalidade"}
    E -->|Apoio sem benefício| S["Recibo sem novo direito"]
    E -->|Plano ou reciprocidade| T["Concessão única por origem"]
    T --> F["Estorno afeta somente a origem correspondente"]
    Q --> H["Exibir apenas a decisão confirmada"]
```

- Preservar gratuito, doação voluntária sem vantagem, contribuição avulsa com escolha expressa de reciprocidade, contratação por período e benefício não financeiro como modalidades independentes. Sem pré-seleção, faixas por piso inclusivo, confirmação ao mudar de faixa, dispensa de benefício, vigência e reversão claras. Condicionar ativação à validação jurídica, fiscal, do provedor e do canal.
- Preservar Checkout Pro em teste Brasil/web/BRL, Pix e cartão elegíveis conforme tarifas, valor em unidades menores, câmbio e calendário. Renovação manual mensal/anual. Proteger segredos, conferir titular, destinatário, moeda, valor e ambiente, validar notificações e consultar o estado oficial. Registrar atomicamente intenção, efeitos únicos por evento e revisões nas fases correspondentes. Tratar duplicatas, ordem invertida, falhas, contestação e estorno. Nunca liberar por retorno do navegador.
- Manter [OpenAPI v1](https://github.com/GuinalzID/RCF-transversal/blob/2d59861006a0278172a078b68e8c76e3ceef94b5/acervo/assinaturas-api/contratos/http/v1/openapi.json), esquemas 1.0/1.1 e compatibilidade de `/direitos`. `/resumo` reúne primeira página de contratos, identidade e direitos com uma autenticação. `/comprovante` só admite reutilização para leitura autorizada no mesmo contexto. Preservar `idPessoa` e `idAutenticacao` com tipo e emissor. CPF apenas sintético até aprovação da fonte privada e finalidade.
- Verificar contexto independente, assinatura, sessão, revisões, recurso e expiração. Prova temporária exclusivamente em memória. Atraso máximo de atualização somado à validade deve caber na janela de revogação. Invalidar na troca ou revogação conhecida. Revalidar antes da entrega se expirar em voo. Falha significa “Direito não confirmado”, com nova tentativa e opção gratuita explícita quando disponível.

### Critérios específicos dos consumidores

**Livra.me** conserva abertura pública e bloqueios de publicação até homologação. Onde a franquia for habilitada, manter três cálculos por hora e sete por 24 h em janelas móveis, débito atômico único por sucesso, bônus de 240 h condicionado a prova válida de desafio de 30 min. Preservar preços de referência e regras de câmbio. Cada resolução paga exige nova confirmação online, com limite de revogação de 300 s. Não repetir cálculo ou débito. `livrame` continua excluído do apoio financeiro enquanto seu perfil não mudar.

**Lucro de Bordo** conserva acesso gratuito, aviso essencial, sessão por aba, permanência opcional de até 30 dias, isolamento do acervo, consentimento e funcionamento sem armazenamento. Testar abas, reabertura, saída com falha e troca de titular. Não herdar os limites ou cobranças de Livra.me. As operações locais de ambos permanecem nos respectivos motores, sem enviar dados dos cálculos ou prometer antifraude global no navegador.

## 5. Operar gratuitamente e reduzir retrabalho

```mermaid
flowchart LR
    P["Pedido"] --> K{"Tipo"}
    K -->|Uso livre| L["Dispositivo"]
    K -->|Público| E["Arquivo estático versionado"]
    K -->|Privado| T{"Prova reutilizável permitida e válida?"}
    T -->|Sim| V["Conferir localmente e revalidar na entrega"]
    T -->|Não| W["Worker e D1"]
    W --> D{"Confirmado?"}
    D -->|Não| B["Reter o recurso protegido"]
    D -->|Sim| A["Aplicar a decisão"]
```

- Servir abertura gratuita, marca, metadados, catálogo e chaves diretamente, sem executar Worker ou ler D1 na entrega. Reusar o [leitor público](https://github.com/GuinalzID/RCF-transversal/blob/2d59861006a0278172a078b68e8c76e3ceef94b5/acervo/assinaturas-api/src/sdk/publico.ts) e o princípio de localização determinística do [Caminus](https://github.com/CaminusURI/Caminus/blob/main/_i.caminus/docs/tecnica/banco-distribuido.md). Começar por produto e revisão. Agrupar arquivos se o volume justificar. Validar assinatura, integridade e validade. Publicar manifesto por último, manter a revisão completa válida e prever rotação. Nenhuma base pública de usuários, hashes pessoais ou assinantes.
- Sem servidor dedicado, serviço pago obrigatório ou upgrade automático. Evitar polling, escrita por leitura, tarefa por assinante e renovação simultânea em várias abas. O Worker atual lê `produtos` antes de responder a OPTIONS. Medir cache de preflight e lista confiável de origens sem enfraquecer a autorização real.
- Aferir [limites da conta](https://developers.cloudflare.com/workers/platform/limits/) e [D1](https://developers.cloudflare.com/d1/platform/pricing/). Orçar com todos os projetos, ambientes, índices, falhas e rajadas. Referência inicial de 100 mil requisições/dia, 10 ms de CPU por invocação, 5 milhões de linhas lidas e 100 mil escritas/dia. Medir por rota, incluindo armazenamento, renovações, repetição e serviços externos. Reservar margem para eventos financeiros e conciliação. Reduzir relatórios antes de operações essenciais.
- Exemplo hipotético de 104 mil → 55 mil requisições diárias no [estudo consolidado](https://github.com/GuinalzID/RCF-transversal/blob/2d59861006a0278172a078b68e8c76e3ceef94b5/RCF.md). Não extrapolar para produção. Medir também intervenções manuais, custo de IA e tempo em cada integração. A economia de 80% discutida no planejamento era ilustrativa.

## 6. Execução, corte e aceite

- [x] Preservar na branch o acervo comercial, recortes de integração, documentos, código, templates, questões pendentes e evidências locais. Conferir a árvore de origem, hashes e links internos novos.
- [ ] Comparar novamente as cinco revisões, alterações locais, issues e trabalhos em curso antes de cada promoção. Incorporar deltas sem sobrescrever. Mapear requisito → ativo → destino → commit → teste → pendência → responsável. Conservar autoria e restrições de licença.
- [ ] Revisar a branch de migração preservando a ancestralidade do gestor. Aprovar contratos comuns e compatibilidade antes das substituições. Não executar workflows históricos, hooks ou configurações de publicação arquivadas.
- [ ] Provar Conta entre dois domínios e dois IdPs. Testar login, recusa, vínculo ocupado, perda de acesso, SSO permitido ou negado, troca, expiração, logout, revogação, isolamento de ambientes e custos.
- [ ] Adotar os ativos no repositório mantenedor de cada produto. Reproduzir contratos, empacotamento, backup e restauração D1, testes de cobrança, falhas, estorno, acessibilidade e equivalência visual. Homologar os serviços externos em ensaio isolado e registrar evidência antes de habilitar.
- [ ] Adotar primeiro em Livra.me, depois em Lucro de Bordo e num consumidor fictício limpo. Provar preservação funcional, privacidade, cotas, dados locais, experiência móvel e ausência de integração manual recorrente.
- [ ] Substituir `assinaturas.jcem.pro` e o singular `assinatura.jcem.pro` encontrado no [config do Livra.me](https://github.com/GuinalzID/RCF-transversal/blob/2d59861006a0278172a078b68e8c76e3ceef94b5/acervo/livra-web/config/produto.json) por `assinaturas.id.guinalz.com`. Definir a origem separada da API exigida pelo consumidor. Inventariar DNS/TLS, CSP, CORS, callbacks, OAuth, webhooks, chaves, documentação, CI, registro e releases. Não redirecionar credenciais.
- [ ] Ensaiar reversão e conciliar sem duplicar cobranças ou concessões. Somente após equivalência e aceite, desativar os endereços antigos e arquivar a origem comercial com histórico recuperável. Em divergência, sustar o corte e reconciliar a partir do último estado confirmado.
- [ ] **Em toda issue, TODO e entrega**, exigir documentação explicativa e diagramas Mermaid versionados de arquitetura e fluxos afetados, incluindo caminhos de falha e recuperação. Conferir links, renderização, exemplos e correspondência com o código. Encerrar esta issue somente com matriz completa, aceite por produto e pendências externas resolvidas ou formalmente delimitadas.

