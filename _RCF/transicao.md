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
