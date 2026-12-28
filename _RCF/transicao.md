# Perfil de transição 1 · ensaio isolado

O [RCF comum](https://github.com/GuinalzID/RCF-transversal/blob/dev/RCF.md) rege a migração. A identidade do titular e o direito comercial têm autoridades diferentes. Preservar o modo público e a implementação anterior até equivalência e aceite. A configuração de ensaio não habilita produção.

```mermaid
sequenceDiagram
  participant P as Produto
  participant C as Conta
  participant A as Assinaturas
  P->>C: Código com PKCE S256, state e nonce
  C->>C: Sessão admitida, provedor e consentimento
  C-->>P: Retorno exato com código único
  P->>C: Troca com verificador
  C-->>P: ID do cliente e acesso à API
  P->>A: Token de acesso e produto
  A->>C: Conferir sessão pelo canal privado
  A-->>P: Direitos v1 ou erro
  alt Expirou antes de entregar
    P->>A: Nova leitura sem repetir cálculo
  else Saída ou troca
    P->>P: Cancelar e descartar dados em voo
  end
```

Cada cliente público possui origem HTTPS, retorno exato, produto, ambiente, provedores e perfil fixos. O código só vale para a transação iniciada e expira em até 60 s. ID token RS256 com nonce e audiência do cliente não autoriza a API. Exigir acesso RS256 de tipo at+jwt, emissor HTTPS de Conta, audiência da API, client_id, sub, sid, jti, perfil aplicativo, ambiente, produto, escopo e prazo máximo de 300 s. Revogação, sessão desconhecida, vínculo ausente ou falha retêm a entrega protegida. Chaves, códigos e tokens privados ficam fora de logs e estado persistente do navegador. [OIDC](https://openid.net/specs/openid-connect-core-1_0.html) · [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700) · [RFC 9068](https://www.rfc-editor.org/rfc/rfc9068).

## Cadastro e entrega

Fixar o cliente, o produto, a origem da distribuição e a chave de confiança no instalador. Projetar a configuração pública sem dados de provedores privados. Guardar o mapa de clientes na Conta e a relação de origens do preflight no serviço comercial. Revisões são imutáveis e crescentes. Publicar o manifesto assinado por último. Aceitar a última revisão íntegra durante uma falha parcial somente enquanto vigente. A consulta real volta a conferir origem no D1. A biblioteca controla o retorno e mantém a prova em memória.

A sessão persistente da Conta requer escolha positiva e limite por cliente de até trinta dias. Sem adesão, emitir cookie de sessão. A suspensão invalida sessões e bloqueia nova entrada. A política de expurgo limpa somente dados transitórios. Preservar pares e direitos para conciliação. Gratuidade, aviso, acervo e exclusão seletiva continuam sob responsabilidade do consumidor. A franquia local é opcional e exclusiva do Livra.me.

## Escopo adicional para indicação

O perfil federado de teste admite a [primeira utilização declarada](https://github.com/GuinalzID/assinaturas/blob/dev/RCF.md) conforme IND1–4. O cliente explicitamente habilitado pode solicitar o escopo adicional indicacoes. A Conta vincula o escopo solicitado ao código. O gestor exige sessão ativa, titular vinculado, autorização de produto e aceite separado para a atribuição. Manter leitura sem indicação para os demais pedidos. A [matriz de adoção](../ADOCAO.md) registra a validação e os limites.
