# Lucro de Bordo · contrato da aplicação web

## FT-085 · consumidor da calculadora

A aplicação web DEVE manter o fluxo aprovado em [0990c41](https://github.com/LucroDeBordo/core/tree/0990c41/docs/ux) e a experiência pública preservada em [21ec4a6](https://github.com/LucroDeBordo/core/tree/21ec4a6/src). Este repositório responde pela interface, consentimento, consultas BCB e FIPE, formulários, persistência local, acessibilidade, arquivos, impressão e entrega no domínio `lucrodebordo.jcem.pro`. [PENDENTE-CODIGO]

A aplicação DEVE usar exclusivamente a versão fixa do [contrato do CORE](https://github.com/LucroDeBordo/core/blob/dev/_RCF/distribuicao.md) por HTTPS em `cdn.lucrodebordo.jcem.pro`. Conferir integridade antes de executar, limitar novas tentativas, aceitar apenas cache íntegro dessa versão e manter o acervo intacto em falha. A interface não substitui o motor por fórmulas locais. Para qualquer release ou implantação, exigir a prova integral e verificada da versão exata do CORE em TS puro, JS + WASM e em todos os destinos Rust nativos, incluindo erros e omissões. No caminho WASM a aplicação não calcula regras nem decide migração para outro motor. [PENDENTE-CODIGO]

## Critérios incorporados por referência

O [registro de origem e plano consolidado](https://github.com/LucroDeBordo/core/blob/21ec4a6/.ia.rules/state/contexts/FT-081/master.md) conserva fontes, adendos, aceites e pendências das FTs 001–085. Aplicam-se neste produto os itens de UI, experiência, consentimento, armazenamento, rede, impressão e site das [especificações versionadas](https://github.com/LucroDeBordo/core/tree/21ec4a6/_RCF) e [contrato web original](https://github.com/LucroDeBordo/core/blob/21ec4a6/RCF.md). Aritmética, migração, validação de dados, projeções, diagnósticos e simulação permanecem no CORE. Formatos, versões, unidades, estados e falhas são transversais para garantir a interoperabilidade.

1. [#1](https://github.com/LucroDeBordo/core/issues/1) · teclado, movimento, navegação, resultado e impressão A4.
2. [#2](https://github.com/LucroDeBordo/core/issues/2) · painéis, isolamento de cenários, incidência e acesso ao editor de origem.
3. [#3](https://github.com/LucroDeBordo/core/issues/3) · custos, opcionais, retorno, arquivo compatível e restauração após recusa.
4. [#4](https://github.com/LucroDeBordo/core/issues/4) · períodos, etapas, FIPE e serviços conforme FT-082 aprovada. Conferir os quatro perfis de veículo, 320 a 1366 px, ambos os temas, resumo e detalhamento.
5. [#5](https://github.com/LucroDeBordo/core/issues/5) · manter a separação física dos repositórios. Testar o consumidor com a mesma versão e as mesmas entradas do motor de referência. A migração de domínio depende de acesso contínuo, HTTPS, retorno comprovado e validação de bytes na origem final.

A habilitação do login da FT-053 continua condicionada à configuração e homologação próprias. O corte do domínio e a divulgação de versão nova não são efeitos do build.
