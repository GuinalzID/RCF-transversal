# RCF-2 · comentário de 27/12/2026

[Origem](https://github.com/GuinalzID/RCF-transversal/issues/2#issuecomment-8133017370) · FT-003 e FT-004 · _RCF/espelhamento.md

O produto `https://github.com/GuinalzID/mirroring-from-free-to-pai` DEVE ser agnóstico de organização, repositório e projeto, ou seja, seu funcionamento DEVE ocorrer em qualquer repositório que precise ser continuamente replicado para outro quando receber commit/push.

Ser fail-safe é obrigatório, entendendo por fail-safe a blindagem contra falhar, tentar, por multiplos métodos, multiplas formas, multiplas funções e arcteturas diferentes, concluir o objetivo, para somente após esgotadas as soluções tenicas, falhar graciosamente, sem causar perda ou corrupação de dados.
