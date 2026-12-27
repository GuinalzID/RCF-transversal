# Lucro de Bordo

<img src="src/public/icone.svg" alt="Símbolo Dobra do Lucro de Bordo" width="64" height="64">

Calculadora de viabilidade para motoristas de aplicativo. Compare jornadas, custos por quilômetro e metas de lucro a partir de períodos trabalhados ou corridas. O relatório apresenta o resultado mensal, a composição dos custos e a referência mínima para uma oferta.

Este repositório mantém a aplicação web. O [CORE](https://github.com/LucroDeBordo/core) fornece o cálculo executado no dispositivo. O [site](https://lucrodebordo.jcem.pro/) utiliza o módulo ES2024 da [versão 0.1.15 do CORE](https://github.com/LucroDeBordo/core/releases/tag/v0.1.15).

## Experimentar

No site, leia o aviso e escolha **Novo**. Informe 120 km e R$ 240 de repasse por dia, selecione o mês e os dias de trabalho, ajuste o veículo e confira os custos antes de calcular. Compare as jornadas e salve uma cópia JSON. A projeção depende das premissas e da cobertura dos gastos.

## Desenvolvimento

Use Node.js 24.22.1 ou posterior da série 24 e npm 10.9.4. Execute na raiz deste repositório.

```sh
npm ci
npm run build
```

O build produz `dist/site`. As releases são preservadas separadamente em `dist/releases`. Para calcular, o navegador precisa obter o módulo da [versão fixa](src/config/core.json) ou ter a mesma versão já verificada em cache. Enquanto essa distribuição estiver indisponível, o ensaio local com o artefato conferido permite testar a integração. O Chrome é necessário para os testes de navegador com Playwright.

## Acesso e privacidade

[Configuração do Google e critérios de ativação da FT-053](docs/acesso-google.md)

O login está desativado na [configuração de acesso](src/config/acesso.ts). A consulta de salário mínimo e a pesquisa de veículo dependem de serviços externos. Mantenha uma cópia dos dados antes de trocar de navegador ou limpar o armazenamento. Em falha de integridade, a inicialização é interrompida antes de abrir o acervo.

## Documentação

- [Compatibilidade da versão 0.1.16](docs/compatibilidade.md) reúne os testes de navegador e de preservação dos cálculos.
- [Integração e validação](docs/integracao.md) explica como ensaiar a versão, conferir os resultados e verificar a entrega.
- [RCF](RCF.md) delimita as responsabilidades do consumidor e a integração com o motor.
- [Governança operacional](AGENTS.md) orienta contribuições e preservação das frentes.
- [Estudo de cores](docs/cores/estudo.md) apresenta as propostas experimentais sem mudar a identidade vigente.

## Autoria e licença

[JeanCarloEM](https://www.jeancarloem.com) · [repositório](https://github.com/LucroDeBordo/lucrodebordo) · [Mozilla Public License 2.0](LICENSE.md). Uso, modificação e redistribuição conforme a licença.
