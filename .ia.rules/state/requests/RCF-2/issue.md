# Estudo, Validação Arquitetural e Implementação de Espelhamento Automatizado Inter-Organizacional no GitHub

Os nomes de organização são meramente ilustrativo.
Se o estudo for favorável, e recomendar aprovar o mecanismo, o repositório que implementará o mecanismo, agnóstico do repositório consumidor será o `https://github.com/GuinalzID/mirroring-from-free-to-paid` ou outro para o qual este migre/transfira; neste caso, uma issue com evidencias, coesa, coerente, suscinta, mas suficientemente descritiva, contendo em anexo o estudo inteiro realizado, deverá ser criado no repostório de implementação, solciitando a normatização e implemnentação. Aquele repositório DEVER utiliazar/instalar a governança https://github.com/Axiotrel/governance.

## 1. Papel e Diretriz Operacional
Atue como Arquiteto de Soluções DevOps e Especialista em Governança e Automação no GitHub. Sua missão é conduzir uma análise técnica profunda, pesquisa de viabilidade, avaliação de riscos e documentação estruturada sobre a arquitetura de sincronização e espelhamento automatizado (*mirroring*) de repositórios privados entre múltiplas Organizações do GitHub, com foco em otimização financeira e isolamento de fronteiras operacionais.

---

## 2. Contexto e Premissas do Problema
Atualmente, a plataforma GitHub exige planos pagos (como o plano *Team* ou *Enterprise*) para habilitar o recurso **GitHub Pages** em repositórios privados. Quando um ecossistema digital é dividido em múltiplas Organizações — onde cada Organização representa um domínio de negócio, marca ou linha de produto distinta —, manter assinaturas pagas em todas elas gera custos recorrentes elevados e subutilizados, especialmente quando a única funcionalidade paga estritamente necessária nas organizações de desenvolvimento é a publicação de sites estáticos a partir de código-fonte privado.

---

## 3. Objetivo e Finalidade da Arquitetura Proposta
* **Objetivo Principal:** Estabelecer uma topologia multi-organizacional híbrida que permita o desenvolvimento, gestão e versionamento de produtos em **Organizações de Origem (Plano Gratuito)** com repositórios privados, enquanto centraliza a hospedagem e publicação web (GitHub Pages) em uma única **Organização de Destino (Plano Pago)**.
* **Finalidade Estratégica:**
  1. **Otimização de Custos:** Concentrar o licenciamento pago em apenas uma organização dedicada à infraestrutura de publicação, eliminando a necessidade de assinaturas múltiplas.
  2. **Isolamento de Fronteiras e Governança:** Preservar a separação lógica, administrativa e de identidade entre diferentes produtos/organizações sem misturar o código-fonte ativo, *issues*, *pull requests* e históricos de gestão na organização de hospedagem.
  3. **Automação Contínua (*Push-Based*):** Garantir que cada alteração consolidada (commit/push) no repositório privado de origem seja propagada automaticamente, de forma determinística e em tempo real, para um repositório espelho privado na organização paga, acionando o deploy do GitHub Pages.

---

## 4. Meios, Formas e Topologia Técnica Discutida
A solução fundamenta-se na transição de um modelo *Pull-Based* (onde um fork busca atualizações periodicamente via `cron`) para um modelo ***Push-Based* (orientado a eventos)**, dado que o operador detém controle administrativo sobre ambas as pontas:

1. **Nomenclatura e Mapeamento de Destino:**
   * Cada repositório privado `Produto` pertencente a uma `OrganizacaoOrigem` (gratuita) é mapeado para um repositório privado dedicado na `OrganizacaoPaga` seguindo o padrão inequívoco: `OrganizacaoPaga/{OrganizacaoOrigem}_{Produto}`.
   * O repositório de destino não deve ser um "Fork" formal do GitHub (para evitar restrições de visibilidade e herança indesejada de metadados), mas sim um repositório independente que recebe espelhamento via Git.

2. **Mecanismo de Disparo e Transporte (GitHub Actions):**
   * **Gatilho:** Evento `on: push` na branch de produção (ex: `main`) do repositório na `OrganizacaoOrigem`.
   * **Execução:** Workflow utilizando `actions/checkout@v4` com `fetch-depth: 0` (histórico completo) seguido de `git push --force` direcionado à URL HTTPS autenticada do repositório correspondente na `OrganizacaoPaga`.
   * **Alternativa de Desacoplamento:** Disparo de evento via API (`repository_dispatch`) da origem para o destino, delegando a execução do build/sync ao runner da organização paga.

3. **Autenticação e Segurança:**
   * Utilização de **Fine-Grained Personal Access Token (PAT)** emitido sob a propriedade da `OrganizacaoPaga`, restrito estritamente à permissão `Contents: Read and write` nos repositórios de destino.
   * Armazenamento centralizado do token como **Organization Secret** (`DEPLOY_ORG_TOKEN`) nas `OrganizacoesOrigem` para herança segura entre repositórios sem exposição em código.

4. **Pipeline de Build (Estático vs. Compilado):**
   * Para sites estáticos puros (HTML/CSS/JS), o espelhamento direto da branch `main` alimenta o GitHub Pages.
   * Para aplicações que exigem compilação (React, Next.js, Vite, Astro, Hugo), o build pode ocorrer na origem (enviando apenas o artefato final `dist/` para a branch `gh-pages` do destino) ou no destino (aproveitando a cota maior de minutos de Actions do plano pago).

---

## 5. Evidências e Restrições Técnicas Levantadas
Durante a concepção desta arquitetura, foram identificadas as seguintes evidências operacionais e limites da plataforma GitHub que devem ser considerados na análise:
* **Inviabilidade de Escuta Passiva Inter-Organizacional:** O GitHub não permite que um repositório de destino escute nativamente eventos de `push` de outra organização sem configuração ativa na origem ou intermediários externos.
* **Cotas de Execução (GitHub Actions Minutes):** Organizações no plano gratuito possuem limite de **2.000 minutos/mês** para repositórios privados, enquanto o plano Team oferece **3.000 minutos/mês**. Um espelhamento puro via `git push` consome aproximadamente 10 a 15 segundos por execução (~8.000 deploys/mês dentro da cota gratuita), mas builds pesados podem impactar esse limite se executados na origem.
* **Suspensão de Agendamentos:** Workflows baseados em `schedule` (`cron`) são desativados automaticamente pelo GitHub após **60 dias** de inatividade de commits no repositório, reforçando a superioridade do gatilho `on: push`.
* **Integridade de Histórico:** O uso de `--force` no `git push` de espelhamento é seguro e necessário apenas porque o repositório de destino atua estritamente como espelho *read-only* de publicação, garantindo resiliência contra *rebases* ou reescritas de histórico na origem.

---

## 6. Escopo do Estudo e Entregáveis Exigidos
Com base em todas as especificações acima, execute as seguintes etapas de pesquisa, avaliação e documentação:

### Etapa A: Pesquisa e Validação Técnica
1. Verifique a documentação oficial atualizada do GitHub sobre **GitHub Pages em repositórios privados**, **Fine-grained PATs inter-organizacionais**, **Organization Secrets**, **GitHub Actions Reusable Workflows** e limites vigentes de **Actions Minutes** e **Storage**.
2. Investigue se há implicações nos Termos de Serviço (ToS) do GitHub referentes ao uso de uma organização paga como hub centralizado de publicação para múltiplas organizações gratuitas do mesmo proprietário/ecossistema.
3. Pesquise alternativas de autenticação mais seguras ou modernas que o Fine-grained PAT (como **GitHub Apps** instalados nas organizações para geração de tokens efêmeros de curta duração).

### Etapa B: Análise Crítica e Matriz de Avaliação
Elabore uma avaliação técnica rigorosa cobrindo:
1. **Segurança e Superfície de Ataque:** Riscos de comprometimento do token centralizado, escopo de permissões, rotação de credenciais e isolamento entre repositórios.
2. **Escalabilidade e Manutenção:** Como automatizar a criação do repositório na `OrganizacaoPaga` via API do GitHub (`POST /orgs/{org}/repos`) caso ele ainda não exista no primeiro push, e como centralizar o workflow YAML via *Reusable Workflows* para evitar duplicação de código em dezenas de produtos.
3. **Estratégia de Build e Artefatos:** Comparativo técnico (vantagens, desvantagens e consumo de minutos) entre compilar o site na `OrganizacaoOrigem` versus compilar na `OrganizacaoPaga`.
4. **Tratamento de Falhas e Concorrência:** Riscos de *race conditions* em múltiplos pushes simultâneos (`concurrency` group no Actions), falhas de rede e estratégias de *rollback*.

### Etapa C: Documentação e Rastreabilidade em Git
Todo o resultado deste estudo deve ser consolidado, versionado e rastreado em um repositório Git seguindo rigorosamente as regras abaixo:
1. **Estrutura de Diretórios:**
   * `/docs/01-analise-viabilidade-e-tos.md` (Pesquisa oficial, limites e conformidade)
   * `/docs/02-arquitetura-e-seguranca.md` (Diagramas em Mermaid, comparação PAT vs. GitHub App, matriz de riscos)
   * `/docs/03-estrategia-ci-cd-e-espelhamento.md` (Análise de build, concorrência e escalabilidade)
   * `/workflows/mirror-reusable.yml` (Implementação de referência comentada e pronta para produção)
   * `/README.md` (Índice executivo, resumo das decisões arquiteturais - ADR - e guia de implantação)
2. **Controle de Versão (Git):**
   * Inicialize o repositório (ou crie uma branch dedicada `docs/arquitetura-espelhamento-pages`).
   * Realize **commits atômicos, semânticos (Conventional Commits) e rastreáveis** para cada etapa concluída (ex: `docs(viabilidade): adiciona analise de limites e termos do github`, `feat(ci): adiciona workflow reutilizavel de espelhamento`).
   * Cada documento deve conter referências explícitas às evidências técnicas coletadas, evitando generalizações, omissões ou simplificações que comprometam a precisão da engenharia.

