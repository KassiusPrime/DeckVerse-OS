# Baseline local — 17/12/2026

`checkpoint-baseline-2026-12-17.json` preserva o snapshot anterior: 51 textos de produção verificados por MD5, Arcane por ID exato e duas cartas. `checkpoint-consolidado-60.json` acrescenta as oito associações sem ID aprovadas explicitamente pelo usuário (YGO, MH, RE, SF, SONIC, LD, TF, VAMP); não são associações automáticas por nome. São 60 coleções e duas cartas, não 60 textos editoriais aprovados. Todos requerem revisão de fidelidade; o arquivo anterior permanece histórico.

AOT: substituição local pela candidata integral de 351 caracteres da lista 05/09, em revisão prioritária. A duplicata original AOT/JJK permanece no baseline histórico. The Boys: candidata 05/09 encurtada de 408 a 390 caracteres sem cortar a frase, em revisão prioritária. Ambos preservam texto e fonte anteriores na entrada consolidada. DC permanece com 183 caracteres e sinalização prioritária para expansão/regeneração. Nenhuma dessas alterações foi aplicada à produção.

A auditoria mecânica completa está em `auditoria-consolidado-60.json`: 62 entradas, 6 com alertas de tamanho: DC 183, Resident Evil 409, Lady Death 436, Transformers 406, A-Train 21 e Aang 35. As três candidatas acima do limite foram preservadas sem edição e exigem correção. Não há duplicatas ou ausência de pontuação final sinalizadas no consolidado. O histórico está em `auditoria-baseline-original.json`; duplicatas exatas, similaridade >= 90% e possíveis finais truncados são alertas heurísticos, não prova de completude ou cânone.

## Gerador isolado

`scripts/codex/generate_drafts.py` lê checkpoint local e lista JSON de jobs. Cada job exige `key`, `collection`, `name`, `type` e `evidence` (lista de objetos `url` HTTPS e `excerpt`). Fontes são fornecidas pelo operador; o programa não as coleta nem verifica. Tipos e limites iguais ao auditor. Ordena capas primeiro e bloqueia cartas enquanto houver capa pendente no checkpoint ou nos jobs; nunca substitui texto existente exceto item explicitamente marcado `correcao_prioritaria_regeneracao`, guardando a entrada anterior. Tudo é rascunho com revisão humana obrigatória.

Exemplo: `python scripts/codex/generate_drafts.py --checkpoint artifacts/codex/checkpoint-consolidado-60.json --jobs jobs.json --output rascunhos.json --dry-run`. Sem `--dry-run`, configure por ambiente `GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY` ou `OPENAI_API_KEY` e, opcionalmente, os respectivos `*_MODEL`. Na ordem indicada, usa fallback quando provedor ou validação falha; retries para falhas temporárias com backoff e Retry-After. O resultado sai em arquivo novo exclusivo, com checkpoints atômicos a cada 10 e no final. Para continuar, use o último resultado como novo `--checkpoint` e outro nome de saída. Interrupção pode perder até nove rascunhos não salvos; não execute escritores simultâneos. A execução real envia fatos fornecidos ao provedor escolhido; `--dry-run` não acessa rede nem cria saída. Nenhuma credencial é incluída no checkpoint.

Não há integração de publicação, escrita no Supabase, backup/rollback remoto ou coleta automática neste incremento. `gacha_v2` estava desativada na última consulta e não foi alterada. A geração real depende de acesso aos provedores e credenciais do ambiente; não foi executada aqui.

## Atualização diegética

Nova versão `checkpoint-diegetico-v1.json` preserva o checkpoint anterior. Os quatro textos fornecidos foram incorporados com histórico, AOT e The Boys receberam `revisao_pendente` e A-Train/Aang foram marcados para regeneração. A auditoria `auditoria-capas-diegetica-v1.json` encontrou metalinguagem em 56 das 60 capas; a fila `fila-reescrita-diegetica.json` aguarda evidências. AOT e The Boys continuam nessa fila apesar da aprovação das correções anteriores. Portanto o gerador **continua bloqueando cartas** até resolver os alertas das capas: aprovar aquela revisão não pode tornar 56 textos não conformes válidos. A fila não é uma lista de jobs pronta (não contém evidências).

`roster-gaps-report.md` e `roster-gaps.json` são parciais; não representam a auditoria de todas as obras nem justificam inclusão automática. Fases 2–4 ainda estão pendentes no roadmap.

### Complemento de escopo

`novas-colecoes-quarentena.json` e `docs/propostas-colecoes-quarentena.md` registram sete rascunhos/specs para revisão e fontes, incluindo Kengan/Omega como prioridade e Ultimate como sub-bloco. `scripts/codex/audit_roster.py` compara snapshot fornecido com checklist explícito por ID completo e aliases exatos, apenas como sinal para revisão, sem deduplicar ou criar entidades. A auditoria Marvel complementar segue parcial e JJK Modulo requer fonte oficial e delimitação de continuidade. O auditor de dossiês e a migration proposta não são implantação; o coletor de mídia/evidências, plano de publicação seguro e geração em massa ainda não foram implementados.

### Anexos e piloto — atualização

Os anexos recebidos são PDFs, não os nomes JSON/Markdown indicados. O conteúdo do primeiro foi extraído do PDF e conferido: 60 IDs exatos, campos `chars` iguais ao texto e 0 alertas em `auditoria-capas-60-diegeticas-v2.json`. Novo checkpoint `checkpoint-60-diegeticas-v2.json` preserva o histórico por `previous_entry`, além de `previous_synopsis` e `previous_source`. Em teste dry-run, A-Train não é mais bloqueado por capas. O checkpoint completo mantém dois alertas das duas cartas curtas e todas as capas continuam sujeitas a revisão editorial.

O segundo PDF forneceu 60 seções em `guia-elenco-60-extraido.json` mas a comparação completa com snapshot de `cards` ainda não foi realizada; consulte o relatório de lacunas para os limites. O coletor MediaWiki e o plano SQL de sinopses são locais e parciais. O piloto de 3 dossiês é apenas estrutural, com fontes de inventário e sem alegação de cânone. Veja `docs/codex-execucao-local.md` para dependências, comandos e restrições.

Atualização do lote: `run_batch.py` retoma localmente a partir de manifesto de fontes selecionadas; adaptadores Jikan/AniList/RAWG/TMDB/ComicVine e fallback MediaWiki têm testes com mocks, não coleta real. SuperHeroAPI, auditoria de elenco completa, manifesto completo e dossiês com fontes canônicas permanecem pendentes. O plano de sinopses aceita `--dry-run` explicitamente e nunca executa SQL.
