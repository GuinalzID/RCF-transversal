<!-- assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 · licença pendente -->
<!-- Redação assistida por IA · FT-002 · revisão humana pendente -->
# Mercado Pago · pagamento de um período

[Guia](../README.md) / Operação · [Serviços](../integracao/terceiros.md) · [Segurança](seguranca.md)

**Implementado e ensaiado localmente.** O vendedor é uma pessoa física que recebe pelos próprios produtos. A primeira integração usa Checkout Pro via preferências. A aprovação comercial, os testes no Mercado Pago e a ativação externa permanecem pendentes. O catálogo público de demonstração continua gratuito e separado.

## Quem faz o quê

```fluxo
Pessoa | Escolhe um mês ou um ano e aceita o preço em reais
Portal | Envia a oferta e o meio escolhido, sem dados do cartão
Gestor | Reserva a compra e o recebedor no D1
Serviço privado | Abre a página hospedada do Mercado Pago
Mercado Pago | Recebe Pix ou cartão e avisa a API
Gestor | Consulta o pagamento e libera o período confirmado
```

Por exemplo, a pessoa aceita R$ 11 por um mês. Fechar a página ou voltar ao aplicativo não comprova pagamento. Após a confirmação, o período começa na data de aprovação e termina no aniversário mensal, no fuso contratado. Cancelar preserva o tempo pago. Para renovar depois do vencimento, conferir o novo preço e pagar outra vez. Não há débito automático. Um preço baseado em dólar segue a [regra da cotação](cambio.md). Começar a homologação com preço fixo em BRL enquanto o calendário cambial estiver pendente.

## Fronteiras e configuração

| Local | Configuração | Alcance |
|---|---|---|
| Portal | Incluir apenas `https://www.mercadopago.com.br` nas origens de checkout desse perfil | A pessoa informa dados financeiros na página do provedor. Não guardar o link em análises ou logs |
| API integrada de teste | `PAGAMENTOS` como binding do serviço `assinaturas-pagamentos-teste` | Só essa API chama o serviço privado. A amostra não recebe o binding |
| Worker privado | `wrangler.pagamentos.jsonc`, `AMBIENTE=teste`, sem rota pública, D1 ou identidade | Recebe do gestor a oferta sem referência cambial, produto, intenção e meio. Envia ao provedor título, ID do produto, preço, restrições e referência opaca |
| Segredos do Worker privado | `MP_ACCESS_TOKEN_TESTE` para chamar a API e `MP_WEBHOOK_SECRET_TESTE` para autenticar notificações | Definir em [Cloudflare Secrets](https://developers.cloudflare.com/workers/configuration/secrets/) no serviço de teste. Nunca em Git, SDK, chat, variáveis públicas ou D1 |
| Recebedor | `MP_VENDEDOR_TESTE` como identificador numérico em texto no serviço privado | Conferir com `conta` na política. É identificador operacional, sem poder de autenticar. Não usar CPF |
| D1 integrado | Aplicar 0001 a 0006 em ordem antes do Worker | `avulsos` fixa conta, contrato, fuso, cobrança, aprovação e próxima verificação. `avisos_avulsos` registra tentativas sem crédito. `rodadas` separa a última tentativa do cursor confirmado. Sem cartão ou corpo da notificação |

A política de teste usa `provedor=mercadopago`, `pais=BR`, `canal=web`, `moeda=BRL`, `checkout` igual à origem acima e fuso do produto. A oferta exige `casas=2`, período `mensal` ou `anual`, `renovacao=manual` e meios `pix` ou `cartao`. Confirmar custo, vigência e limite de cada tarifa antes de liberar a combinação. O campo `homologado` controla a admissão pela política. Só usar dados sintéticos em ambiente isolado para ensaio. A marcação por si só não prova aprovação do fornecedor.

## Homologar sem dinheiro real

### Apoio de valor livre no ensaio local

A migração `0005-apoios.sql` preserva as ofertas existentes. A reserva em `contratos` fica sem plano, sem oferta compartilhada e sem renovação. A tabela `apoios` conserva o aceite imutável. A fila de `avulsos` continua verificando o pagamento mesmo após a retirada da política. Para recuar, suspender novos apoios e manter as migrações já aplicadas e um leitor compatível até encerrar a conciliação.

O exemplo executável está em `testes/worker.test.ts`, no cenário “apoio”. No produto fictício, o campo opcional `apoio` de `produtos.configuracao` indica o produto, ambiente de teste, canal web, publicação e autorizações jurídica, fiscal, do provedor e da loja. Esses indicadores simulados não credenciam uma operação real. O perfil Livra.me e as indicações ficam fora deste fluxo.

A política informa versão, BRL, finalidade, franquia gratuita, uso, devolução, contestação, meios com mínimo e máximo em centavos e faixas por piso crescente, recurso e período. Cada meio exige tarifa válida. Sem autorização ou política compatível, o histórico continua disponível e o canal fecha para novas operações. Uma mudança de condições exige nova versão e atualização da revisão do produto.

| Operação do portal | Resultado |
|---|---|
| `GET /v1/produtos/{produto}/apoios` | Até 20 recibos recentes do titular. Quando elegível, também retorna as condições e o identificador de aceite vinculado à conta |
| `POST /v1/produtos/{produto}/apoios` | Requer autenticação reforçada, chave de intenção, versão, aceite, valor, moeda, meio, confirmação e escolha. Enviar o piso somente para receber o benefício |
| Consulta posterior pelo mesmo GET | Distingue pagamento pendente, confirmado ou estornado e efeito pendente, dispensado, concedido, revertido ou em revisão |

Em resposta incerta, consultar antes de qualquer nova tentativa. Não reenviar a criação ao provedor. A dispensa gera apenas recibo. Um benefício usa a origem `apoio`, com início na confirmação e fim exclusivo. Ações não financeiras usam desafio, prova e recibo de bônus próprios. Sem verificador autorizado, o canal permanece desligado. Contestação ou retirada de consentimento passa pelo atendimento. Não recolher conteúdo social ou dados de simulações.

Antes de uma oferta externa, validar por produto e local o recebedor, enquadramento, tarifas, condições de suporte e obrigações documentais. O teste não classifica excedentes como doação nem presume licença livre. Para uso independente de eventual núcleo livre, verificar a licença e os avisos de cada versão, os arquivos cobertos, o acesso ao fonte correspondente e os requisitos locais. A franquia do portal não integra esse núcleo. Nenhum núcleo de terceiro é distribuído neste ensaio.

### Configuração externa pendente

1. No [painel de desenvolvedor](https://www.mercadopago.com.br/developers/panel/app), criar a aplicação Checkout Pro via preferências. Confirmar elegibilidade da conta PF, país Brasil, [vendedor e comprador distintos de teste](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-preferences/test-accounts). O vendedor de teste é criado automaticamente. Usar o **User ID** desse vendedor. Criar um comprador brasileiro fictício se ainda não existir. Nunca usar credencial de produção.
2. Executar `npm run build`, `npm test` e `npm run test:lib`. Conferir `dist/worker/mercadopago.mjs`. Implantar separadamente o serviço privado e o Worker completo de teste, apenas após validar conta Cloudflare, banco exclusivo, limites, origens e serviço de identidade. Não apontar para a amostra pública. Sem vínculo do portal, a contratação autenticada permanece fechada.
3. Configurar no painel [Webhooks de pagamento](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-preferences/payment-notifications) para a URL HTTPS de teste da rota `/v1/produtos/{produto}/webhook/mercadopago`. Substituir o produto pelo identificador autorizado. Cadastrar o segredo de assinatura no cofre privado. A URL é específica do produto. Homologar inicialmente um produto por vez e validar a entrega para cada novo produto antes de incluí-lo.
4. Fazer as [compras de teste](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-preferences/integration-test/test-purchases) pelo portal com Pix e cartão à vista. Verificar meios efetivamente exibidos, ausência de parcelas, preço, vencimento e recebedor. Se um meio não estiver disponível para simulação, deixá-lo pendente. Não substituí-lo por pagamento real.
5. Registrar em relatório restrito data, versão, meio, resultado, contagens de eventos e concessões. Omitir identificadores pessoais, credenciais, cabeçalhos, links e corpos de respostas. Reprovar a ativação se algum critério abaixo falhar.

| Ensaio | Resultado esperado |
|---|---|
| Mesmo aceite enviado duas vezes | Uma preferência. Mesmo destino enquanto estiver pendente e válido |
| Pagamento aprovado | Um direito por recurso, no produto e no período aceitos |
| Recusa, autorização sem pagamento ou página de sucesso | Nenhum crédito novo |
| Conta diferente, assinatura vencida ou valor divergente | Nenhum crédito. Verificar a ocorrência |
| Primeira notificação ausente | A conciliação recupera o pagamento pela referência, sem nova cobrança |
| Reenvio e estorno integral | Acesso concedido uma vez e revogado apenas na origem estornada |
| Encerramento, vencimento e novo aceite | Tempo já pago preservado. Nova intenção somente depois do fim ou da revogação |

## Cadastrar as credenciais sem compartilhá-las

1. Em **Suas integrações**, abrir a aplicação e localizar **Credenciais de teste**. Acessar o Access Token somente nessa seção. O Checkout Pro também usa o prefixo `APP_USR` em teste. O prefixo, inclusive `TEST-` em integrações anteriores, não comprova o ambiente.
2. Em **Cloudflare → Workers & Pages → assinaturas-pagamentos-teste → Settings → Variables and Secrets → Add**, selecionar **Secret** para cada item. Preencher `MP_VENDEDOR_TESTE` com o User ID numérico do vendedor fictício e `MP_ACCESS_TOKEN_TESTE` com o Access Token de teste. Colar apenas no destino conferido. Evitar sincronização e histórico da área de transferência. Salvar com **Deploy**. A chave pública, o Client Secret e a senha do comprador não entram no Worker.
3. Aguardar a URL HTTPS da API integrada de teste. Em **Webhooks**, selecionar o ambiente de teste e o evento **Pagamentos**. Nunca informar o endereço da amostra ou do serviço privado. Se só houver modo produtivo, interromper a configuração. Depois de salvar, registrar a assinatura secreta gerada como `MP_WEBHOOK_SECRET_TESTE` no mesmo Worker. Conferir os três nomes e o tipo **Secret**, sem revelar valores. Na ausência de qualquer item o serviço recusa a operação.

**Identidade do vendedor.** Antes de criar uma preferência ou consultar pagamentos, o Worker usa o Access Token de teste somente nos dois destinos fixos. [A consulta de identidade](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-orders/resources/credentials) usa `GET https://api.mercadolibre.com/users/me`. Do perfil recebido, o serviço exige o ID configurado, país BR, site MLB e [marcador de usuário de teste](https://developers.mercadolivre.com.br/pt_br/produto-consulta-de-usuarios/servico-consulta-de-usuarios) `test_user`. Não grava o perfil. Dados ausentes ou divergentes bloqueiam inclusive a criação da preferência. A API de pagamentos usa `https://api.mercadopago.com`. Redirecionamentos são recusados. Confirmar esses campos com a conta fictícia real na homologação antes da ativação.

## Contrato e recuperação

O serviço consulta os meios da conta e envia uma [preferência](https://www.mercadopago.com.br/developers/pt/reference/online-payments/checkout-pro-preferences/create-preference/post) válida por 30 minutos. Aceita `init_point` na origem brasileira com caminho `/checkout/v1/redirect` e somente `pref_id` da preferência confirmada. Resposta incerta mantém a intenção pendente. Não repetir o POST automaticamente. Prazo externo compartilhado de quatro segundos e respostas JSON de até 64 KiB. Falha, redirecionamento ou excesso bloqueiam o resultado.

A [notificação](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-orders/resources/notifications/webhooks) usa `type=payment`, `data.id`, `x-request-id` e `x-signature`. O adaptador valida HMAC-SHA256 e tolerância de cinco minutos. Consulta o [pagamento](https://www.mercadopago.com.br/developers/pt/reference/online-payments/checkout-pro-preferences/get-payment/get) pela API e exige `live_mode=false`. O gestor confere titular pelo contrato, conta, produto, meio, valor, moeda, início e versão da oferta. Registra vínculo e evento em um lote e tenta aplicar o efeito em outro. A confirmação do recebimento indica registro durável. Para confirmar acesso, conferir o direito. Somente `approved` integral pode concedê-lo. Estorno parcial, múltiplas cobranças ou mudança de aprovação exigem revisão.

O Worker completo agenda uma rodada a cada 15 minutos, com até três produtos e três intenções vencidas por produto. A [busca por referência](https://www.mercadopago.com.br/developers/pt/reference/online-payments/checkout-pro-preferences/search-payments/get) tem janela limitada. Conferir até cinco resultados e consultar o detalhe por ID. Se o índice omitir uma cobrança já vinculada, o ID registrado ainda permite consultá-la. Resultados ambíguos ou incompletos bloqueiam a nova concessão. Reconsultar diariamente contratos com fim conhecido até o vencimento. Conferir também notificações de estorno posteriores. Medir atraso, cota e capacidade na homologação.

1. Se aparecer `checkout-incerto`, localizar o protocolo do titular no produto e ambiente corretos. Verificar a intenção e a cobrança no provedor antes de outra operação. Redirecionamento, tempo decorrido, tentativa recusada e busca vazia são insuficientes para concluir a situação da intenção.
2. Conferir `conciliacao-avulso` e `revisao-avulso` pelo protocolo. Erros usam recuo crescente a partir de 15 minutos. A ausência de confirmação começa a contar após uma hora da intenção ou imediatamente se já houver fim registrado. Seis falhas suspendem a consulta automática desse item. Uma primeira confirmação tardia autenticada ainda pode ser processada.
3. Usar [Reagendar verificação](conciliacao.md) após apurar a causa. Incluir recusas antigas paradas por busca vazia. Se houver outra compra aberta, encaminhar o conflito para revisão. Não forçar crédito, recusa, devolução nem nova cobrança. Conferir evento, vigência e revogação da mesma origem após o processamento.

Em incidente, suspender novas ofertas, revogar e substituir os segredos no provedor e no cofre, conferir acessos e [conciliar](conciliacao.md) antes de reativar. Para voltar à versão anterior, manter as tabelas e os vínculos históricos, reverter os Workers de teste e preservar pendências em revisão. Nunca redirecionar uma cobrança em andamento para outro recebedor.
