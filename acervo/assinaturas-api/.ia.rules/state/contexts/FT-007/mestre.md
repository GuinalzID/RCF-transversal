# FT-007 e FT-008 · Apoio e pagamentos

## Execução de teste · 27/12/2026

Titular via chat, [adendo 02](../../requests/FT-007/adendo-02.md), SHA-256 a6eba20629c600372ccdc72b30371b26d9e865d7ecfba854ba6dbc45ca806107. FT-007 aceita. FT-008 autorizada integralmente no teste sobre 35a56c0. [FT-002](../FT-001/produto.md) em paralelo lógico. Sem ativação externa, CPF, indicação ou promoção de branch.

1/3 Implementar e testar contrato aditivo, política optativa e escolha em unidades menores. 2/3 Após contrato, persistir aceite isolado, reutilizar conciliação e validar recibo, reversão e recuperação. 3/3 Integrar portal e documentação, verificar jornadas, SDK empacotado, build e mapa. Critérios APO1–6, inclusive retirada da política sem perda de histórico. Comparar bytes dos artefatos sob a mesma configuração.

1/3 Contrato v1 aditivo e regras de escolha. TypeScript e 8 testes de fronteira passaram, inclusive piso intermediário, dispensa, versão divergente e centavos. As entradas agent:git-add e agent:git-commit retornaram COMMAND_DEGRADED sem operação. Uso do Git nativo por arquivo, sem incluir a frente concorrente FT-009.

2/3 Migração 0005, aceite imutável, fila existente, pagamento sem plano, consulta de recibos e efeito seletivo. TypeScript e 71 testes em 9 arquivos passaram no Windows com Miniflare local, incluindo reentrega concorrente e estorno prévio. EACCES de loopback no isolamento, repetição com permissão local. Nenhuma migração remota.

3/3 Prévia interativa de teste no portal existente. WEB-BROWSER e WEB-STATIC, sem página editorial nova. Tabela, valor, opção, revisão, pagamento, espera, histórico e retorno. Manter Vite, Preact, módulos SCSS e controles HTML nativos por compatibilidade com o protótipo e ausência de custo de outra biblioteca de ícones ou formulários. Validar refluxo, teclado, dois temas e três motores. Sem UI de produção.

## Resultado local · 27/12/2026

3/3 concluída em teste. FT-008 aguarda validação da prévia pelo titular. Contrato e SDK c7fc528, processamento d56344a, portal e documentação 60142a3, foco e teste integrado d1c135b. Rastreabilidade 702870b, APO1–6 verificados no mapa de 116/116 entradas. A [FT-002](../FT-001/produto.md) exercitou sessão e provas com fontes sintéticas em 1d6442e.

Windows, Node 24.24.0 e npm 10.9.4. Vitest 76/76 em dez arquivos. Build e comparação de 22 artefatos do SDK, Worker e portal sem divergências. O pacote passou nos consumidores NodeNext e Bundler com o mesmo SHA-512. Script principal do portal de 151.447 para 177.650 bytes (24,11 kB gzip), ante 195.470 na primeira integração. Carregamento sob demanda do apoio, 8,23 kB de JavaScript e 0,87 kB de CSS.

Playwright 27/27 em 34,3 s, Chromium, Firefox e WebKit. Na redução de R$ 15 para R$ 14,99 o WebKit perdia o foco. Após correção, duas repetições das duas jornadas passaram antes da rodada completa. Corrigida a visibilidade do atalho para o conteúdo. Larguras de 320, 390, 768, 1024 e 1440 px, temas claro e escuro, verificações automáticas com axe no Chromium. Capturas locais em dist/capturas/apoio-{claro,escuro}{320,1440}.png. Sem certificação de acessibilidade. Sessão e provedor simulados, sem cobrança, implantação, migração remota ou publicação.

## Verificação normativa

FT-007, RCF §12 APO1–6. Acréscimo de 3.808 bytes (cerca de 950 tokens estimados a quatro bytes por token) na mesma leitura, seis contratos novos de escolha, fronteiras, pagamento e validação. Sem substituição das 91 entradas anteriores. Rastreio oficial validou 97/97. Módulos alcançáveis e alvos relativos presentes. Não antecipar ativação da FT-008. A correção independente de E1–E3 e MP3 segue na FT-002.

## Origem e escopo

Titular via chat em 27/12/2026. [Pedido](../../requests/FT-007/request.md) b43808ba87b24ba8f158a8fab8b678170dfd53761440154ba61fe388037f2e11, [corpo aprovado](../../requests/FT-007/adendo-01.md) fe6b9f101c6b776a53e4204129a31e1f5d3052a91f1b7b1c3ee1652178ed42ce (SHA-256, LF). [github:jcempro/assinaturas-api#1](https://github.com/jcempro/assinaturas-api/issues/1) · Implementar doações e reciprocidade funcional sem assinatura por contribuições financeiras e não financeiras. Aceite local do parecer FT-006. Inbox de governança em simulação apenas, pois o destino configurado é outro repositório. Sem alteração remota ou aprovação da #2.

Base aprovada 5d19473, RCF.md 34.713 bytes e 91 entradas validadas. Sem recusa indexada. Preservar C1–C5, I1–I4, P1–P4, E1–E3, B1–B2, L1–L4, MP1–MP3, perfis alheios e compatibilidade SDK v1. Consumidores do contrato são o gestor, o portal, aplicativos e verificação de rastreabilidade. Escopo exclusivo da raiz, testes sintéticos, sem cobrança real, publicação, nova dependência ou mudança de fornecedor.

1. [FT-007](../../fronts/FT-007.ia). Definir regra seletiva na raiz do RCF, sem dispersar a mesma política por aplicativo. Cobrir gratuito, escolha livre com ou sem benefícios, intervalos, elegibilidade, privacidade, erro e efeito efetivo. Validar links, pendências e causalidade antes de autorizar a próxima fase.
2. FT-002, etapas 2–3 já autorizadas por FT-003 e pelo pedido corrente. Corrigir independentemente falhas em E1–E3 e MP3, inclusive ausência confundida com recusa, divergência de escopo, falha parcial, aprovação tardia, repetição, revisão e revogação. Validar contra dados sintéticos, regressão e build.
3. [FT-008](../../fronts/FT-008.ia) após validação normativa e autorização posterior. Integrar por política optativa, com testes de fronteira, contrato, escolha, concessão única, reversão seletiva e experiência acessível. Validar custo e falhas. Não presumir tarifas, catálogo real, infraestrutura ou permissão de produção. Origem não financeira sem verificador permanece inativa.

## Consolidação de 27/12/2026

FT-008 aceita pelo titular. Ver [adendo 01](../../requests/FT-010/adendo-01.md) do titular via chat, SHA-256 63d81bd8d019a0082c3be57f47e89b4a870df6e2ba45bc4ee64b83a13f9ab439.
