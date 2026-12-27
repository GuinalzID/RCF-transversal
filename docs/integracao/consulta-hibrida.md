<!-- jcempro/assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md §13 · autoria e licença do produto não declaradas -->
<!-- Redação assistida por IA · FT-010 aceita · FT-011 em teste -->
# Como consultar planos e confirmar acesso

[Guia](../README.md) / Integração / Consulta híbrida

**Situação da entrega.** A arquitetura está especificada no [RCF, seção 13](../../RCF.md#13-consulta-híbrida-e-revalidação-por-produto). A FT-011 implementa o fluxo em teste local com chaves efêmeras e contas fictícias. Os produtos sem a nova configuração continuam usando [HTTP e SDK](consumo.md). A amostra externa permanece independente.

Imagine que Ana abre o aplicativo Ateliê, vê o preço do plano Pro e tenta exportar um desenho. A pergunta **“Quanto custa o Pro?”** tem resposta comum a todos. A pergunta **“Ana pode exportar agora?”** depende da conta, do pagamento e da hora. A arquitetura é híbrida porque combina um arquivo público para a primeira pergunta com uma decisão privada para a segunda.

## 1. Quem participa e por quê

| Componente | Responsabilidade |
| --- | --- |
| Aplicativo consumidor | É o produto que executa a função, como exportar o desenho. Exibe o resultado e pede confirmação antes de entregar um recurso protegido. |
| Portal do cliente | Permite escolher ofertas, consultar contratos e solicitar cancelamento. Só reúne dados da pessoa autenticada. |
| Provedor de identidade (IdP) | Confirma o login e emite um token, a credencial temporária da sessão. O Firebase é um exemplo. |
| SDK | É a biblioteca de integração. Faz pedidos à API, confere respostas e decide quando uma confirmação precisa ser renovada. |
| Worker | É o serviço que executa as regras no servidor. Confere sessão, vínculo, preço, pagamento e direitos. Protege a chave privada de emissão de comprovantes. |
| D1 | É o banco privado do gestor. Preserva vínculos, ofertas, contratos, eventos e direitos entre acessos e dispositivos. |
| Provedor de pagamento | Cobra e envia notificações ao Worker. O gestor verifica os dados recebidos antes de conceder acesso. |
| Publicador e hospedagem estática | O primeiro prepara arquivos comuns. A segunda entrega cópias desses arquivos sem executar o Worker da API a cada visita. |

Um **direito** é a permissão para executar uma função durante um intervalo. O **comprovante de direito** é uma resposta assinada de curta duração. O recibo bancário comprova outra coisa e não substitui essa resposta.

## 2. O caminho de uma consulta

```mermaid
flowchart TD
  A[Abrir o aplicativo] --> B[Consultar o catálogo público]
  B --> C[Escolher um recurso protegido]
  C --> D[Confirmar a sessão e o vínculo]
  D --> E{Reutilização permitida e prova válida?}
  E -->|Sim| F[Conferir assinatura e direito do recurso]
  E -->|Não| G[Consultar o Worker com a sessão]
  G --> H[Worker consulta o D1]
  H --> I{Decisão conclusiva?}
  I -->|Sim| K
  I -->|Não| J[Informar direito não confirmado]
  F --> K{Direito ativo até a entrega?}
  K -->|Sim| L[Entregar o recurso]
  K -->|Não| M[Revalidar se venceu ou informar ausência de acesso]
```

Na primeira tentativa, o aplicativo pede a decisão ao gestor. Na próxima, consulta o modo do produto. Se puder aproveitar uma confirmação anterior, confere novamente seu prazo e contexto. Se a operação depender de um servidor, esse servidor faz a própria validação. Alterar o texto de um botão no navegador não libera o recurso.

**Dois identificadores acompanham a mesma pessoa.** `idPessoa` é a referência estável do titular dentro do produto. `idAutenticacao` identifica a associação usada para conferir o vínculo. Os valores abaixo estão abreviados.

| Conta no produto | idPessoa | tipoAutenticacao | idAutenticacao |
| --- | --- | --- | --- |
| Ana, com CPF vinculado | pessoa-a7 | cpf | resultado versionado de gerarHashHibrido |
| Rui, sem CPF vinculado | pessoa-b8 | idp | sujeito atribuído pelo provedor |

O sujeito é o código que o provedor atribui à conta. Conferir também emissor, projeto, produto e ambiente. A sessão válida fornece o contexto de comparação. Copiar os dois IDs de uma resposta alheia não cria uma sessão válida.

Com CPF obrigatório, a vinculação ocorre antes do ingresso no produto. O gestor verifica a associação com a pessoa, calcula o identificador sem guardar o número e reserva o vínculo no banco. Dois logins que tentem registrar o mesmo CPF não criam duas pessoas. O segundo segue para recuperação ou vinculação explícita com prova dos dois acessos. O consumidor recebe o par privado e dispensa o CPF nas consultas. Identificadores iguais, sozinhos, não demonstram quem está fisicamente usando uma conta compartilhada.

## 3. Configurar um produto em teste

O operador autorizado do gestor prepara a configuração. O desenvolvedor do aplicativo recebe a origem HTTPS aprovada, o ambiente, o código do produto e a chave pública raiz por um canal confiável. As chaves privadas e as credenciais do banco ficam fora do aplicativo.

1. Selecionar o produto `atelie` no ambiente `teste`. Obter a última configuração privada aprovada e conservar a revisão anterior para recuperação. Não copiar credenciais de produção.
2. Na cópia privada, por exemplo `teste/atelie/configuracao-atelie.json` na área de trabalho protegida do operador, manter o documento completo. Esse endereço é uma sugestão de organização local. O gestor lê a configuração importada no banco. O formato é JSON, texto com pares de nome e valor.
3. Incluir `consulta-hibrida-v1` uma vez na lista `requer`. Dentro de `dados.politica`, conservar os campos de identidade, moeda, cobrança e recursos. Alterar somente os campos do exemplo. O trecho **não substitui o arquivo inteiro**.
4. Enviar pelo fluxo administrativo autenticado com o manifesto de origem e integridade, a ficha que identifica o arquivo e permite conferir se chegou intacto. Conferir na prévia produto, ambiente, diferença entre revisões, prazos e impacto. Confirmar em teste. Se a versão mudou durante a edição, partir da nova revisão.
5. O gestor valida e grava a política completa em `produtos.configuracao` e o número da revisão em `produtos.revisao` no D1. Ler de volta a revisão aplicada. Não editar o banco ou os arquivos gerados à mão. Antes de autorizar produção, executar os ensaios da seção 7.

| Campo do documento | Valor de exemplo | O que conferir |
| --- | --- | --- |
| `tipo` e `formato` | `"configuracao"` e `"1.1"` | Informam qual leitor interpreta o documento. |
| `produto` e `ambiente` | `"atelie"` e `"teste"` | Identificam o destino. `"producao"` é isolado e exige homologação própria. |
| `revisao` | `8` | Inteiro crescente. A revisão 8 sucede a 7. Para desfazer, reapresentar o conteúdo anterior como 9. |
| `geradoEm` | `"2026-12-27T15:00:00Z"` | Hora da geração. Z indica o horário universal UTC. |
| `requer` | `["consulta-hibrida-v1"]` | Capacidades obrigatórias. Um leitor antigo precisa recusar a importação para evitar ignorar uma regra de acesso. |
| `dados.politica` | Objeto de configuração completo | O ponto indica onde entrar no arquivo. Abrir `dados` e depois `politica`. |

**Como ensaiar a importação.** Aplique as migrações até `0006-hibrida.sql` no banco descartável. Em um produto de teste com fonte de origem autorizada, entre como administrador com autenticação reforçada. Em **Revalidação do acesso**, selecione `configuracao.json` e o manifesto privado de origem. Clique em **Conferir arquivos**. Compare a revisão e os prazos. A prévia interrompe novas emissões temporárias por até dez minutos. Espere o prazo indicado para que as provas anteriores vençam e confirme a revisão. Atualize o painel para conferir o número. Uma alteração concorrente exige nova prévia.

A tela usa `POST /v1/produtos/{produto}/admin/configuracao` com o texto original em `arquivo`, o objeto `manifesto`, a revisão `anterior` e `confirmar` falso na prévia e verdadeiro na aplicação. O manifesto privado traz caminho, mídia, tamanho em bytes, SHA-256, revisão, produto, destino e versão. O adaptador privado `HIBRIDA` confere a origem com uma referência independente. A operação aceita a política inteira e permite mudar só a consulta híbrida e sua validade. Para recuar, use uma revisão superior em modo online. Preserve as tabelas e os vínculos.

### Exemplo A · Confirmar a cada utilização

```json
{
  "validadeSegundos": 30,
  "consultaHibrida": {
    "exigirCpf": false,
    "modoRevalidacao": "online",
    "limiteRevogacaoSegundos": 300,
    "atrasoMaximoSegundos": 60
  }
}
```

Cada exportação inicia uma consulta. Os 30 segundos limitam a duração da resposta dentro daquela operação. Uma segunda exportação cinco segundos depois ainda exige nova consulta. Este é o comportamento exigido nas resoluções pagas do Livra.me.

### Exemplo B · Reutilizar por um período curto

```json
{
  "validadeSegundos": 120,
  "consultaHibrida": {
    "exigirCpf": true,
    "modoRevalidacao": "temporaria",
    "limiteRevogacaoSegundos": 300,
    "atrasoMaximoSegundos": 60
  }
}
```

| Campo | Significado e efeito prático |
| --- | --- |
| `validadeSegundos` | Inteiro de 1 a 300. Limita a duração de cada resposta. Fica fora de `consultaHibrida` porque já existe na política. |
| `exigirCpf` | `true` exige vínculo verificado. `false` dispensa nova coleta. Não apaga vínculo existente. |
| `modoRevalidacao` | `online` consulta a cada operação. `temporaria` permite reutilização em memória na mesma sessão, se o perfil autorizar. |
| `limiteRevogacaoSegundos` | Inteiro positivo. Maior intervalo total admitido entre revogação e bloqueio no consumidor. Respeitar o limite mais rigoroso do perfil. |
| `atrasoMaximoSegundos` | Inteiro a partir de zero. Pior atraso demonstrado para detectar e processar a mudança, incluindo filas, cópias temporárias e incerteza do relógio. Não escolher um valor menor apenas para passar na validação. |

As escolhas de CPF e revalidação são independentes. Um produto com CPF também admite o modo online. Um produto sem CPF pode autorizar a reutilização.

**Como calcular.** No exemplo B, 60 segundos de atraso mais 120 de validade totalizam 180 segundos. Sobram 120 dos 300 permitidos. Se o atraso medido subir para 200, a soma chega a 320. A configuração é inválida. Reduzir a validade para no máximo 100 segundos ou corrigir a demora e medir novamente. Um processo que só consulta mudanças a cada 15 minutos não comprova o limite de 300 segundos.

**Como conferir o vencimento.** Às 14h00min00s o gestor confirma o direito. A resposta chega às 14h00min04s e venceria às 14h02min00s. Se a sessão expirar às 14h01min20s, a prova vence nesse instante. Restam 76 segundos úteis quando a resposta chega. Uma tentativa às 14h01min19s ainda precisa terminar antes do limite. Às 14h01min20s é necessário renovar a sessão e consultar de novo. A assinatura comercial pode continuar ativa até o fim do mês.

Produto antigo sem a capacidade e sem o novo bloco mantém o fluxo v1. Um bloco incompleto, uma opção desconhecida ou uma combinação inválida interrompe a ativação. Não remover `requer` para contornar uma recusa.

## 4. Publicar sem expor os titulares

O publicador lê os dados aprovados e seleciona as ofertas comuns a todos. Remove dados individuais e calcula quando será preciso atualizar preços, tarifas ou cotação. Uma nova assinatura de Ana altera o banco privado e dispensa nova publicação do catálogo.

Para repetir o ensaio local, execute `npm run build` e depois `npm run test:publico`. O segundo comando gera a oferta gratuita de `amostra`, grava a referência pública de teste em `dist/raiz-teste.json`, fora do site, e verifica a leitura. O exemplo vence em uma hora. Cada execução isolada cria chaves novas e requer sua própria referência. Em uma rotação, mantenha a raiz confiável e as chaves públicas anteriores enquanto houver provas válidas. Nunca use as chaves do ensaio em outro ambiente.

Exemplo de saída de teste sob a raiz de distribuição do site. O número 42 identifica o conjunto público e pode ser diferente da revisão 8 da configuração privada.

```text
dist/web/
  publico/v1/teste/atelie/
    manifesto.json
    revisoes/42/
      catalogo.json
      chaves.json
```

1. Gerar `catalogo.json` com as ofertas gerais e `chaves.json` com as chaves públicas que conferem comprovantes. O conjunto de chaves usa o formato JWKS, uma lista de chaves identificadas por código.
2. Publicar os dois arquivos sob a nova revisão. Conferir tamanho, conteúdo e resumo SHA-256 de cada arquivo. Esse resumo identifica os bytes esperados. A origem confiável da informação vem da assinatura do manifesto.
3. Publicar `manifesto.json` por último. É o índice assinado que informa qual revisão está pronta, quais arquivos pertencem a ela e até quando valem. A chave raiz usada para conferir esse índice chega ao consumidor antes do primeiro acesso.
4. Servir a pasta `dist/web/` como raiz do site. No endereço público, omitir `dist/web/`. O exemplo usa um endereço fictício e dispensa token e cabeçalhos privados.

```http
GET /publico/v1/teste/atelie/manifesto.json HTTP/1.1
Host: gestor.example
```

O SDK confere assinatura, ambiente, produto, revisão e prazo antes de seguir os caminhos do manifesto. Reutiliza as cópias locais válidas. Se faltar um arquivo da revisão 43, conserva a 42 completa enquanto válida. Depois disso, consulta o gestor ou informa indisponibilidade. Misturar catálogo 43 e chaves 42 quebra a garantia de integridade.

**Troca de chave.** Publicar a chave pública nova antes de começar a assinar comprovantes com a chave privada correspondente. Conservar a chave pública anterior até vencer a última prova legítima, salvo comprometimento. Se a chave for comprometida, suspender a reutilização afetada e seguir o [procedimento de incidentes](../operacao/seguranca.md).

A hospedagem estática entrega o arquivo diretamente. Configurar o servidor para encaminhar apenas as rotas privadas e dinâmicas ao Worker da API. Se cada pedido de arquivo executar o Worker primeiro, a economia de requisições desaparece. Não enviar o documento privado de configuração, credenciais ou cópias do D1 para a pasta pública.

## 5. Contratar, confirmar e voltar a usar

```fluxo
Aplicativo | Mostra a oferta pública e encaminha a pessoa ao portal.
Portal | Autentica a pessoa e envia a escolha da oferta ao gestor.
Worker | Confere vínculo, elegibilidade, preço e meio antes de criar a cobrança.
Provedor | Recebe o pagamento e notifica o gestor por um canal próprio.
Worker e D1 | Conferem o evento, registram o efeito uma vez e atualizam os direitos.
Portal | Consulta o resumo privado e mostra a situação confirmada ou pendente.
Aplicativo | Pede a decisão do recurso e verifica o par de IDs da sessão.
Servidor do produto | Confere a autorização antes de entregar a função protegida.
```

A notificação automática do provedor é o *webhook*. Ela pode chegar depois que Ana já voltou ao portal. Enquanto faltar confirmação, mostrar a pendência e oferecer atualização explícita. Recarregar a tela não repete a cobrança. Uma doação sem benefício mantém os direitos anteriores. Uma contribuição com benefício só gera o recurso escolhido depois da confirmação prevista na política.

**Rotas do gestor.** Para o Ateliê, acrescentar os caminhos abaixo a `/v1/produtos/atelie`. GET lê dados e POST solicita uma alteração. As rotas privadas usam o token da sessão e um identificador novo por tentativa. Uma mesma intenção de compra conserva sua chave de idempotência, que evita repetir o efeito. Ver [exemplos HTTP e SDK](consumo.md).

| Caminho | Quem usa e quando |
| --- | --- |
| `GET /planos` | Leitura v1 de ofertas. Alternativa online quando a cópia pública não estiver disponível. |
| `POST /contratacoes` | Portal ao confirmar a escolha. O Worker confere novamente os valores no servidor. |
| `GET /resumo` · teste | Portal após login ou atualização. Uma validação de sessão reúne identificação, direitos e primeira página dos contratos. |
| `GET /assinaturas` | Portal para páginas seguintes ou quando os contratos não couberem no resumo. Lista omitida não significa ausência de contratos. |
| `GET /direitos` | Aplicativos v1 para consultar uma decisão online. |
| `GET /comprovante` · teste | Aplicativo integrado à política híbrida. Recebe identificação, decisão e política efetiva. Só recebe prova reutilizável se houver direito ativo e permissão para reutilizar. |

## 6. Conferir a prova e tratar um estorno

Uma assinatura digital permite verificar quem emitiu os dados e se houve alteração. **O texto continua legível.** Por isso o comprovante só circula em canal privado e fica na memória da sessão. Não copiar para URL, histórico, logs ou armazenamento permanente do navegador.

O SDK e o servidor do produto conferem a assinatura JWS com o algoritmo ES256 e a chave indicada por `kid`, o código da chave. Também verificam o tipo do documento, emissor, destinatário, sessão, os dois IDs, ambiente, produto, recurso, revisões e prazo. O consumidor precisa de uma referência autenticada independente para comparar a sessão. Um comprovante do Ateliê não serve em outro produto.

Se houver estorno, o Worker registra a mudança e recalcula as permissões. Um bônus independente pode continuar válido. Uma prova antiga não descobre o estorno sozinha. O consumidor a descarta quando conhece a mudança ou no vencimento, o que vier primeiro. Sair da conta limpa a prova mesmo antes desse prazo. A política temporária não autoriza funcionamento pago offline.

## 7. Verificar a integração antes de liberar

Usar apenas contas fictícias e ambiente de teste. Na aba **Rede** das ferramentas do navegador, observar caminhos e quantidade de pedidos. Nas métricas do serviço, separar requisições ao Worker de arquivos estáticos e conferir linhas lidas e escritas no D1. Não compartilhar capturas com tokens, documentos ou IDs.

| Ensaio | Resultado esperado e ação em caso de falha |
| --- | --- |
| Abrir o catálogo sem login | Arquivos comuns sem dados pessoais e sem invocação da API. Se passar pelo Worker, conferir a ordem das rotas. |
| Abrir o portal integrado | Um resumo autenticado. Se faltarem contratos por tamanho, carregá-los pela rota própria. |
| Executar duas ações em dez segundos com sessão e direito válidos | No exemplo A, duas confirmações online. No B, a segunda reutiliza a prova enquanto admissível. Repetir na hora exata do vencimento e exigir nova consulta. |
| Entrar com outra conta ou trocar apenas um dos IDs | Descartar a prova anterior. Se houver outro login para o mesmo CPF, resolver o vínculo sem transferir a compra. |
| Interromper uma publicação ou alterar o JSON | Recusar o conjunto incompleto ou modificado. Restaurar com revisão superior e conferir o manifesto. |
| Simular aviso duplicado e estorno | Uma concessão por efeito. Medir da revogação até o bloqueio efetivo e manter benefícios de outras origens. |
| Perder acesso à fonte de identidade ou receber chave desconhecida | Renovar por canal confiável. Sem confirmação suficiente, mostrar “Direito não confirmado” e permitir nova tentativa. Nunca descontar franquia automaticamente. |

## 8. Onde localizar cada parte

| Caminho no repositório | Para que serve |
| --- | --- |
| `contratos/arquivos/configuracao-1.1.json` e `catalogo-1.1.json` na mesma pasta | Descrevem o formato dos documentos. Não guardar valores do produto nesses esquemas. |
| `src/worker/arquivos.ts` e `src/worker/ambiente.ts` | Leem o envelope e validam a política. A capacidade obrigatória é `consulta-hibrida-v1`. |
| `src/worker/identidade/sessao.ts` e `migracoes/d1/` | Resolvem a sessão e definem a estrutura persistida. O perfil sintético está em `src/sdk/documento.ts`. |
| `contratos/http/v1/openapi.json` e `src/sdk/index.ts` | Descrevem as chamadas implementadas e a biblioteca que as executa. O portal usa `consultarResumo()` e o aplicativo usa `consultarComprovante()`. |
| `src/worker/http/consultas.ts`, `src/worker/pagamentos/` e `src/portal/portal.tsx` | Ligam a leitura do banco, os eventos financeiros e a tela do cliente. |
| `wrangler.jsonc` e `dist/web/` | Configuração de teste do Worker e saída gerada para o site. A publicação estática de teste usa `constructor/publico.mjs`. |

Para continuar, consultar o [contrato de consulta híbrida](../../_RCF/consulta-hibrida.md), o [roteiro de testes](../operacao/ambientes.md), as [credenciais e respostas a incidentes](../operacao/seguranca.md) e a [conciliação financeira](../operacao/conciliacao.md).
