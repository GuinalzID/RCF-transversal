# FT-053 · Acesso com Google

A aplicação pública continua sem login obrigatório, conforme a autorização posterior da FT-063. Os cenários públicos já foram [comparados](ux/validacao.md). Uma conta fictícia do estudo não valida uma sessão do provedor.

## O que precisa do responsável pela instância

1. No [Console do Firebase](https://console.firebase.google.com/), abra o projeto do Lucro de Bordo ou crie um se ainda não houver. A aplicação não requer Analytics. Em **Configurações do projeto → Geral → Seus apps**, selecione o app Web existente ou registre um pelo ícone **Web**. O site continua no GitHub Pages.
2. Em **Authentication → Método de login**, habilite **Google**, informe o e-mail de suporte solicitado e salve. Em **Authentication → Configurações → Domínios autorizados**, confirme ou adicione `lucrodebordo.jcem.pro` sem protocolo nem caminho. O CDN não hospeda a tela de login.
3. Em **Configurações do projeto → Geral → Seus apps**, abra o app Web e escolha **Configuração** no trecho do SDK. Para atualizar uma instância existente, volte ao mesmo app. Forneça apenas os quatro valores públicos `projectId`, `apiKey`, `authDomain` e `appId`. Não envie senha, chave privada, token, arquivo de conta de serviço ou segredo OAuth.

Consulte o [registro do app Web](https://firebase.google.com/docs/web/setup?hl=pt-br) e a [habilitação do Google](https://firebase.google.com/docs/auth/web/google-signin?hl=pt-br).

## Retomada pela equipe da aplicação

- Confirmar o projeto e os quatro campos na [configuração](../src/config/acesso.ts). O contrato usa o domínio padrão do Firebase. Preservar o acesso atual até que o provedor e a origem estejam prontos. Os testes de configuração não comprovam que o serviço aceita a sessão.
- Validar a entrada com uma conta autorizada, cancelamento, popup bloqueado, nova visita com e sem permanência, mudança de conta, saída e isolamento de cálculos. A autenticação interativa cabe ao titular.
- Conferir `node scripts/verificar-login.mjs`, `npm run app:verify`, `node scripts/conferir-site.mjs --entrada` e o ciclo de entrega da UI. Após instalação verificar a origem pública, bloqueio antes do login e reabertura. Não publicar uma configuração parcial.

## Continuidade do registro

A [ficha histórica](https://github.com/LucroDeBordo/core/blob/8613844af8e414bb3c45939c95e6cecf5097a3c1/.ia.rules/state/fronts/FT-053.ia) de SHA-256 `2520ace4c298e5b50434222f5c684c82bd37972fcab521f6e492723255daa2d7` foi recebida em [FT-053](../.ia.rules/state/fronts/FT-053.ia) com o ID, o instante, a dependência e os critérios originais. A [fonte](https://github.com/LucroDeBordo/core/blob/8613844af8e414bb3c45939c95e6cecf5097a3c1/.ia.rules/state/requests/FT-052/request.md), o [adendo](https://github.com/LucroDeBordo/core/blob/8613844af8e414bb3c45939c95e6cecf5097a3c1/.ia.rules/state/requests/FT-052/adendo-01.md) e o [plano de origem](https://github.com/LucroDeBordo/core/blob/8613844af8e414bb3c45939c95e6cecf5097a3c1/.ia.rules/state/contexts/FT-052/master.md) ficam no histórico. O trabalho restante pertence somente ao consumidor.
