# GuinalzID · contratos transversais

O GuinalzID oferece identidade federada e acesso comercial aos sites e aplicativos do mantenedor e aos produtos de terceiros sob sua gestão. O [RCF transversal](RCF.md) define as responsabilidades e a migração. [Como conferir a transferência](PRESERVACAO.md) documenta as provas de origem, os testes, os limites e o que permanece em andamento.

| Onde trabalhar | Entrega |
| --- | --- |
| [RCF-transversal](https://github.com/GuinalzID/RCF-transversal) | Contratos entre produtos, diagramas, decisões, proveniência e aceite |
| [conta](https://github.com/GuinalzID/conta) | IdP e UI de entrada em `conta.id.guinalz.com` |
| [assinaturas](https://github.com/GuinalzID/assinaturas) | Portal, administração e autoridade comercial em `assinaturas.id.guinalz.com` |
| [ServiceProvider](https://github.com/GuinalzID/ServiceProvider) | Biblioteca única dos consumidores, configuração, componentes opcionais e testes de contrato |

## Leitura do acervo

1. Comece pela [matriz de preservação](PRESERVACAO.md) e pelo [inventário verificável](inventario.json).
2. Consulte a [origem comercial](acervo/assinaturas-api/RCF.md), as [frentes em curso](acervo/assinaturas-api/handoff.md), os [ensaios da consulta híbrida](acervo/assinaturas-api/.ia.rules/state/contexts/FT-010/mestre.md) e o [estudo Compasso](acervo/assinaturas-api/constructor/prototipo/README.md).
3. Compare os perfis de [Livra.me](acervo/livra-web/_RCF/registro.md) e [Lucro de Bordo](acervo/lucro-web/docs/acesso-google.md). A [origem do gestor](acervo/livra-core/docs/gestor/RCF.md) e a [evolução da identidade](acervo/lucro-core/_RCF/identidade.md) explicam as decisões anteriores.

`acervo/` e `evidencias/` são registros históricos. Conservar os nomes, endereços, instruções locais, comandos, versões e licenças originais para auditoria. Não executar a partir deles publicação, instalação de hooks, migração remota ou ativação de serviços. Os fluxos de CI arquivados estão fora da raiz de workflows. Os dados dos ensaios não credenciam um ambiente real.

A transferência de arquivos é uma etapa de preservação. A adoção nos repositórios executáveis, a publicação dos domínios e a saída dos sistemas anteriores dependem das provas descritas no RCF.

## Desenvolvimento

A [matriz de adoção](ADOCAO.md) liga origens, issues, revisões, ensaios e impedimentos. Consulte o [perfil de integração](_RCF/transicao.md) e o [limite do piloto de publicação](_RCF/espelhamento.md). Para verificar o acervo, usar Python 3 e `python verificar.py` em clone completo. Para a documentação, Node 24, `npm ci --ignore-scripts`, Chromium da versão travada do Playwright e `npm test`.

[Governança](AGENTS.md) · [Contrato](RCF.md) · [Frentes](handoff.md)

## Autoria, repositório e licença

[GuinalzID/RCF-transversal](https://github.com/GuinalzID/RCF-transversal). Autoria no histórico Git. Licença do produto pendente. A governança Axiotrel mantém MPL-2.0 e os componentes conservam seus avisos de origem.
