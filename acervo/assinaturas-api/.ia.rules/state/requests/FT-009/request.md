# Relativo a identificar se um usuário autenticado é o mesmo usuário, um único indivíduo



Proponho que assinaturas possuas para cada configuração de produto passível de assinatura, uma configuração de exigir CPF. Essa opção é opcional, mas uma vez informado, somente permitirá o registro mediante vinculação de um CPF, e tal CPF deverá ser armazenado publicamente na tabela de consulta de planos via API, entretanto, o CPF não será armazenado de forma crua, e sim, um identificador unico determinicamente gerado a partir dele, com alto custo de processametno para formação de tabelas que permitam retroalimentar.



minha sugestão exige que seja possível executar em client-side e também no lado servidor, assim, a ideia sria um script analogo ao abaixo:
```javascript
import { argon2id } from 'hash-wasm';

/**
 * Helper interno para executar o PBKDF2-HMAC-SHA512 nativo do navegador
 * Retorna um Uint8Array (bytes puros) de 64 bytes (512 bits)
 */
async function pbkdf2Sha512Nativo(inputBytes, saltBytes, iteracoes) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    inputBytes,
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const hashBuffer = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: iteracoes,
      hash: 'SHA-512'
    },
    keyMaterial,
    512 // Saída completa de 512 bits (64 bytes)
  );

  return new Uint8Array(hashBuffer);
}

/**
 * Executa a cascata: PBKDF2-HMAC-SHA512( Argon2id( PBKDF2-HMAC-SHA512(x) ) )
 */
async function gerarHashHibrido(texto, saltString, opcoes = {}) {
  const {
    pbkdf2Iteracoes1 = 150000, // Custo CPU camada 1
    argon2MemoriaKB = 65536,   // Custo RAM camada central (64 MB)
    argon2Iteracoes = 3,       // Custo CPU camada central
    pbkdf2Iteracoes2 = 150000  // Custo CPU camada 2
  } = opcoes;

  const encoder = new TextEncoder();
  const xBytes = encoder.encode(texto);
  const saltBase = encoder.encode(saltString);

  // Criamos salts derivados/distintos para cada camada (Domain Separation)
  // Isso garante que os estados internos das camadas não colidam
  const saltCamada1 = encoder.encode(`layer1:${saltString}`);
  const saltCamada2 = encoder.encode(`layer2:${saltString}`);
  const saltCamada3 = encoder.encode(`layer3:${saltString}`);

  // 1. Primeira camada: PBKDF2-HMAC-SHA512(x)
  const passo1 = await pbkdf2Sha512Nativo(xBytes, saltCamada1, pbkdf2Iteracoes1);

  // 2. Segunda camada: Argon2id(passo1)
  // A biblioteca hash-wasm aceita Uint8Array diretamente no campo 'password' e 'salt'
  const passo2 = await argon2id({
    password: passo1,
    salt: saltCamada2,
    parallelism: 1,
    iterations: argon2Iteracoes,
    memorySize: argon2MemoriaKB,
    hashLength: 64,        // Mantém 64 bytes (512 bits) de largura
    outputType: 'binary'   // Retorna Uint8Array puro para alimentar a próxima camada
  });

  // 3. Terceira camada: PBKDF2-HMAC-SHA512(passo2)
  const passo3 = await pbkdf2Sha512Nativo(passo2, saltCamada3, pbkdf2Iteracoes2);

  // Converte o resultado final (64 bytes) para string Hexadecimal (128 caracteres)
  return Array.from(passo3)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// --- Exemplo de uso ---
(async () => {
  console.time('Tempo de processamento');
  
  const hashFinal = await gerarHashHibrido(
    'minha-senha-ou-dado-sensivel',
    'salt-unico-aleatorio-de-16-bytes'
  );
  
  console.timeEnd('Tempo de processamento');
  console.log('Hash Final (512 bits):', hashFinal);
})();
```

Supostamente, a função acima, para calcular todos os **999.999.990 CPFs matematicamente válidos** usando aquela construção híbrida (`PBKDF2-SHA512` + `Argon2id` + `PBKDF2-SHA512`), um computador doméstico mediano atual levaria entre **1,3 e 2,1 anos** rodando 24 horas por dia em 100% de capacidade. &#x20;



Como o recalculo do hash para conferencia precisa ocorrer em client side, a existencia de salt/hmac aleatório fica eliminado, entretanto, objetivando aumentar o custo da criação de uma tabela de CPF que permita fazer a engenharia inversa,  criação de uma tabela única de salts sem perder a capacidade de buscar o CPF no banco de dados (indexação determinística), a solução padrão na criptografia aplicada é substituir o *salt* fixo único por um **Pool de Salts Determinísticos** (ou *Salting* por Partição/Bucket) combinado com um **Pepper** (chave secreta).



Como o projeto atual pode não suportar muitas consultas de worker+D1, evitar o consumo de qualquer requisição é essencial.



**O Pool de Salts Determinísticos** é uma lista pré-gerada de \\(Y\\) sais aleatórios em que uma função matemática rápida (como o módulo de um hash) atribui sempre o mesmo sal a um mesmo CPF, permitindo que o seu sistema valide o dado com um único cálculo leve enquanto multiplica por \\(Y\\) vezes o tempo e o armazenamento necessários para um atacante pré-computar uma tabela completa. &#x20;



Como o CPF é um dado que identifica uma pessoa, mas não é um dado sensível, e considerando os aspectos acima, o armazenamento de ser hash custoso, de forma publica, vinculada ao registrro da API para consulta, e a possibilidade e compatibilidade para que os consumidores consigam eles mesmos, a partir do CPF calcular 1 CPF exatamente, com baixo impacto na UX do usuário, e assim, valirdar o registro. Parece razoável



Em soma a isso, o Worker+D1 não precisam ser usados para armazenar os dados efetivos da assinatura que podem ser disponibilizados para consulta dos consumidores via API Json estática, distribuída, a exemplo do banco de dados do projeto Caminus existente neste chat. A ideia é que todo o tramite necessário a operacionalzar a efetiva contratação da assinatura ou doação o Worker+D1 seja usados o minimo necessário evitando o consumo de requisitoçoes. Uma vez que  o aplicativo reconhece que a assiantura/(doação com benefícios) foi efetivada, então ele gera/atualiza uma API Json statica, que permite a qualquer consumidor verificar a existencia, prazo e condições, sem depender do Worker+D1.
