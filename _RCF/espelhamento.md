# Distribuição estática por evento

FT-003 e FT-004 · [solicitação integral](../.ia.rules/state/requests/RCF-2/issue.md). Estudar permissões, cotas, termos e concorrência. A referência reside em [mirroring-from-free-to-paid](https://github.com/GuinalzID/mirroring-from-free-to-paid/tree/dev). Aprovação limitada a ensaio de documentação pública com artefato autorizado, mapeamento privado exclusivo, custo limitado e reversão. Proibidos push forçado, replicação de repositório privado integral e implantação dos serviços de identidade ou cobrança no Pages. Exigir prova em ambiente independente antes da adoção.

O destino escolhido para este caso é [Publicados](https://github.com/Publicados), conforme o [adendo](../.ia.rules/state/requests/RCF-2/adendo-01.md). Registrar a organização no perfil de implantação. Não alterar o hub neste escopo.

[Recuperação e portabilidade](../.ia.rules/state/requests/RCF-2/adendo-02.md) exigem seleção de projeto por configuração e transporte alternativo. Para efeito de resultado ambíguo, reconciliar o destino antes de tentar outro método. Identidade, autorização, integridade e ausência de concorrência permanecem obrigatórias em todas as rotas.

O [adendo de publicação](../.ia.rules/state/requests/RCF-2/adendo-03.md) exige acionar a entrega no destino após a réplica confirmada. No perfil Pages o padrão é publicar, com desligamento explícito e verificável. No perfil de artefatos privados é proibido publicar no Pages.

O [adendo de destino](../.ia.rules/state/requests/RCF-2/adendo-04.md) proíbe provisionar o repositório. Mantê-lo privado e independente, criado manualmente. Se o nome não for configurado, usar Publicados/Organização_Produto somente após comprovar o papel de manutenção ou administração de jeanCarloEM na origem. Exigir os dois IDs. A política de origem privada Free precisa restringir a escrita a operadores aprovados. Uma lista de atores por si só não protege um segredo de quem pode alterar o workflow.

O [adendo de governança](../.ia.rules/state/requests/RCF-2/adendo-05.md) exige o ciclo oficial de release e publish e seus hooks no mantenedor. Release verifica a distribuição do motor. Publish envia o pacote e só dispara a implantação de Pages após confirmar a réplica. O [piloto operacional](https://github.com/GuinalzID/mirroring-from-free-to-paid/issues/1) continua separado da validação local.
