# Reconciliação e inventário — leitura de produção

Projeto `rrujnjraonckjdtpsfol`: acesso confirmado via consultas SELECT, sem escrita. A consulta atual confirmou 60 coleções, 51 sinopses de coleção não vazias e 9 vazias; 4.231 cartas, das quais 4.229 não têm sinopse (3.953 ativas). A flag de produção `gacha_v2` retornou `false`. As contagens por coleção, verificadas novamente em SELECT, estão na tabela de `docs/inventario-supabase-2026-12-17.md`.

## Fontes e associação

Na extração anterior da lista 05/09 havia 70 candidatas: 52 com ID completo encontrado no catálogo e 18 sem correspondência exata, das quais oito não tinham ID e dez tinham IDs históricos não encontrados. O reconciliador `scripts/codex/reconcile.py` associa automaticamente apenas por ID completo e dá prioridade à sinopse existente no banco. Não usar nome nem prefixo para resolução. As oito associações adicionais no checkpoint consolidado foram aprovadas explicitamente pelo usuário e não são reconciliações automáticas; Arcane foi identificada por ID exato.

Esta sessão não refez a extração das 70 candidatas: o Markdown de origem não está presente no workspace. O baseline histórico `checkpoint-baseline-2026-12-17.json` preserva 51 textos do banco conferidos anteriormente, Arcane e duas cartas; o arquivo `checkpoint-consolidado-60.json` preserva as associações manuais autorizadas. Os dados de produção não foram sobrescritos.

## Auditoria e pendências

O auditor atualizado, aplicado nesta sessão ao baseline histórico, sinalizou as 54 entradas: 52 capas com alertas editoriais (incluindo duplicata AOT/JJK, truncamento de The Boys e tamanho de DC) e duas cartas curtas. Posteriormente o usuário forneceu 60 textos diegéticos, guardados em `capas-60-diegeticas-v2.json` e `checkpoint-60-diegeticas-v2.json`. Uma nova execução do auditor retornou **60 capas, zero alertas mecânicos**. Esses textos são candidatos locais, ainda sujeitos a revisão de cânone e publicação; não estão necessariamente em produção. Em produção há 9 capas sem sinopse e 51 preenchidas, e preenchimento não equivale a aprovação editorial. Na cópia local há candidatos para as 60 capas, sem capas ausentes mecanicamente; as duas cartas não vazias de produção também precisam de correção editorial.

## Pipeline e próximas frentes

O reconciliador, auditor, exportador REST de leitura, gerador isolado e orquestrador de lotes estão em `scripts/codex/`. O gerador oferece `--dry-run`, prioriza capas pendentes, valida textos, usa credenciais por ambiente e checkpoints locais atômicos; não escreve no Supabase. `docs/codex-execucao-local.md` descreve comandos, escopo e limites. O snapshot completo de 4.231 cartas ainda não está no workspace; a exportação REST não foi testada ao vivo e a auditoria de elenco em 60 obras permanece incompleta. Nenhuma geração em massa foi executada.

As Frentes 2 e 3 continuam planejadas em `docs/roadmap-codex-discord-ingestao.md`. A precedência aprovada é concluir o núcleo e sua revisão antes de novos conectores Discord. Reaproveitar componentes existentes; manter `gacha_v2` desligada até a validação de rollback e integração transacional, e não realizar migrações ou publicação em produção sem autorização e backup verificado.
