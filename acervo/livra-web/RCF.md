# Livra.me · Contratos da interface

A aplicação apresenta objetivos, premissas e poder de compra. G1 e G2, fórmulas, precisão e versões de entrada e saída pertencem ao [CORE](https://github.com/livra-me/core/blob/ec7f57a/RCF.md). A interface preserva integralmente esses resultados e não recalcula o plano. Os módulos abaixo mantêm os IDs da migração, com prevalência de U7 e W1 nos pontos revistos.

- [acesso](_RCF/acesso.md)
- [arquitetura](_RCF/arquitetura.md)
- [dados](_RCF/dados.md)
- [experiencia](_RCF/experiencia.md)
- [interface](_RCF/interface.md)
- [movel](_RCF/movel.md)
- [planos](_RCF/planos.md)
- [registro](_RCF/registro.md)

W1. Em execução de core#4 e core#7, a aplicação DEVE usar apenas o CORE versionado de cdn.livra.me, validar integridade antes de incorporar os módulos ao pacote offline e manter última distribuição válida em falha. Hospedar www.livra.me por Pages de livra-me/livra.me após validação. Preservar livra.me e a reversão. Consumir a consolidação de indices.jcem.pro no pipeline sem expor o navegador, reter a última base válida e calcular separadamente os campos de negócio r e p de I10 e P5–8. Este contrato substitui a obrigação local de consolidar séries e a localização da publicação em A12–15, I14–16 e I30. As fontes próprias da interface passam a MPL-2.0. Manter reservas sobre marca, materiais de terceiros, arquivos internos, históricos privados, titulares e segredos. [c3ddb49]

**Indicadores do [README](README.md).** Cada badge aponta para a fonte que comprova seu conteúdo. Mudanças em versão do CORE, publicação ou licença exigem atualizar o indicador correspondente ou retirá-lo se perder a comprovação.

W2. Para [core#7](https://github.com/livra-me/core/issues/7) e [core#8](https://github.com/livra-me/core/issues/8), a interface DEVE exigir, antes de atualizar o pin de W1, uma versão integral homologada por N12–15 e A17–19 do CORE. Preservar o pin vigente até lá. Usar no Worker a API fornecida, sem recompilar o CORE ou implementar cálculo financeiro na interface. Qualificar o candidato isoladamente, conferir versão, tamanho, hashes, tipos, perfis e paridade com consumidores antigos e testar falha de integridade, indisponibilidade, reentrada, cancelamento, uso offline e retorno ao pin anterior sem perda de planos. Manter uma única versão coerente no pacote e no cache. [PENDENTE-CODIGO]

W3. A seleção web DEVE seguir [N5–6 e N9–11 do CORE](https://github.com/livra-me/core/blob/dev/_RCF/nucleo.md) e A9/A11 do cliente. Com vantagem comprovada, ativar WASM pela fachada tipada. Com vantagem restrita a lotes, limitar a ativação a esses casos. Sem evidência suficiente, preservar o caminho homologado. No caminho WASM, enviar o pedido completo em uma chamada lógica e manter no Rust toda a resolução. Em falha técnica, tentar o TS homologado da mesma versão, identificar a contingência e evitar efeitos duplicados. Erro de domínio não troca o motor. Essa escolha não dispensa a distribuição completa do CORE. [PENDENTE-CODIGO]
