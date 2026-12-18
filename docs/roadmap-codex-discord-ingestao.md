# DeckVerse: plano de integração e bloqueios (2026-12-17)

## Estado verificado

O projeto Supabase visível pelo conector estava INACTIVE; a consulta ao esquema retornou banco inacessível. O projeto indicado em URLs históricas do repositório/documento não foi retornado pela listagem de projetos conectados. Não presumir que são a mesma instância nem restaurar projetos automaticamente. Nenhuma alteração foi aplicada no banco ou Drive.

O documento editorial contém 70 sinopses de coleção: 42 rotuladas ativas à data do documento, 7 com ZIP pendente/inativo, 11 planejadas e 10 arquivadas. Sessenta têm 300–400 caracteres; oito entradas não têm ID de banco. Isso não é inventário atual nem validação canônica. Não usar o nome da obra ou prefixo de mídia sozinho como chave: há colisões documentadas (COL-DS) e diferenças entre ID e imagem.

`scripts/codex/inventory_legacy.py` extrai candidatos em quarentena, sem afirmar que são capas existentes. Rodar com arquivo local baixado do Drive:

```sh
python scripts/codex/inventory_legacy.py /caminho/lista.md --dry-run
python scripts/codex/inventory_legacy.py /caminho/lista.md --output /local/privado/candidatos.json
python -m unittest discover -s tests/codex -v
```

O segundo comando só cria um arquivo novo e nunca sobrescreve outro. O resultado contém texto do usuário: mantenha-o fora do Git. Isto não é seed nem export do Supabase. `audit_checkpoint.py` valida o formato legado do Codex e não o formato de candidatos.

## Frente 1 — mudança proposta, ainda não implementada

Antes: Markdown/nomes -> prompt sem fontes -> JSON e Markdown sobrescritos; leitura inválida pode resultar em estado vazio.

Depois: snapshot autorizado de `collections` e `cards` -> reconciliar IDs estáveis com candidatos documentais e Codex anterior -> conflitos/sem correspondência em quarentena -> validação por tipo -> checkpoint versionado em cópia -> evidências selecionadas por humano -> enriquecimento -> validação/revisão -> plano de publicação -> sincronização autorizada. Capas ausentes primeiro; demais cartas por coleção. Sem evidência suficiente, não gerar nem publicar. Nenhuma conclusão de canonicidade pode ser automatizada apenas por tamanho ou termos proibidos.

Requisitos para implementar: schema real, chave de carta/capa e relações, estado integral do Codex, credenciais rotacionadas somente via env ou Colab Secrets, e política editorial para conflitos. Fazer backup verificável, usar snapshot consistente, escrita atômica com um escritor, retries limitados com jitter e Retry-After, fallback configurável, dry-run sem chamadas de geração ou gravação, relatório por item, limite de orçamento e revisão humana. Publicação transacional por RPC com pré-condição de versão/valor, trilha de auditoria e rollback condicionado que não sobreponha edições posteriores; nunca atualizar produção por suposição.

## Discord — reaproveitar antes de criar

Antes (código atual): `api/discord/interactions.js` verifica interações e chama diretamente serviços/RPCs; já há inventário paginado, decks, perfil e flag `gacha_v2`. Login OAuth Discord já existe em `AuthContext.jsx`.

Depois proposto: Discord -> verificação de assinatura e autorização -> serviços compartilhados de consulta -> Supabase; operações longas -> resposta deferida -> fila/worker existente ou adaptador aprovado -> follow-up. Os comandos devem responder dentro do prazo Discord, deduplicar por ID de interação, limitar taxa e validar proprietário da página. Não há motivo para criar outro bot paralelo. Avaliar capacidade de execução assíncrona no ambiente antes de adotá-la: não disparar trabalho em background dentro de serverless sem persistência.

A flag de Gacha permanece bloqueada até o teste de rollback do Marketplace e integração transacional. Não tratar existência da flag no código como prova de seu estado real. Reutilizar Deck Credits, UUIDs idempotentes, Economy Engine/Ledger/Audit, Event Bus, observabilidade e flags do projeto; não criar moeda gold.

## Ingestão — desenho, não deploy

Antes: importadores existentes recebem dados e há chamadas de fontes em áreas do app; a segurança da proveniência deve ser inspecionada por caminho antes de alteração.

Depois: coletor por fonte e franquia permitida (MediaWiki, Jikan/AniList e APIs licenciadas por mídia) -> cache com TTL, ETag e limites -> adaptador normalizado -> validação item a item e quarentena -> reconciliação por identificadores e universo -> evidências -> enriquecimento somente após coleta -> revisão -> publicação autorizada. IA não descobre entidades ou fontes. Fandom comunitário não é prova automática de cânone; guardar licença, versão, URLs e referências e verificar uso permitido.

## Áreas sensíveis e rollback

* Auth: testes de callback, RLS, identidade vinculada, sessões revogadas e acesso entre contas; nenhum vínculo automático por email isolado.
* Marketplace/Gacha: transações atômicas, concorrência, duplicação por transaction ID, falhas entre débito e crédito, compensação e reconciliação do ledger. Desligar por flag em falha; não reverter operações econômicas por simples restauração parcial.
* Arena: continua protegida; testar autorização, replay, idempotência e integridade antes de ativar.
* Banco: migrações aditivas após backup com restauração testada; rollout com flag, métricas e rollback documentado; evitar qualquer restauração que descarte transações posteriores.

## Atualização: projeto de produção localizado

O conector agora acessa `rrujnjraonckjdtpsfol` em leitura. As contagens e a distinção entre candidatos reconciliados e textos no banco estão em `docs/inventario-supabase-2026-12-17.md`. A seção histórica acima referente ao conector inativo descreve a situação anterior, não o estado atual.

`python scripts/codex/reconcile.py --snapshot snapshot.json --legacy lista.md --dry-run` faz reconciliação exata por ID com um snapshot JSON contendo listas `collections` (id, name, synopsis) e `cards` (id, collection_id, synopsis, is_active). Com `--output novo-relatorio.json`, grava um relatório novo sem sobrescrever arquivo. A chave `collection:ID` é um identificador lógico de auditoria, não nome real de imagem. O relatório inclui checkpoint de capas e divergências, mas não integra o Codex legado nem valida canonicidade. Não passa por produção nem faz chamadas de IA. Para rodar o auditor no checkpoint, extraia a propriedade `checkpoint` para outro arquivo local privado.

Próximos incrementos: (1) export consistente e preservação do Codex anterior; (2) reconciliar fontes com provenance e conflitos, incluindo sinopses atuais de cartas; (3) gerador separado com fontes, limites, retries e checkpoints; (4) testes e revisão editorial. Até lá, não executar geração nem publicar automaticamente.

## Precedência revisada — núcleo antes do Discord (17/12/2026)

0. **Segurança transversal:** Supabase somente leitura nesta fase; `gacha_v2` em produção permanece desativada. Nada de conectores Discord até as quatro fases abaixo. Todo texto, associação e sugestão de novas cartas passa por revisão humana; LLM não comprova cânone.
1. **Regra diegética e capas — em andamento.** Regex anti-metalinguagem e prompt; checkpoint versionado, 4 textos fornecidos e marcações prioritárias; auditoria das 60 e fila local de reescrita. Continuar com fontes e correção das capas da fila; até 60/60 válidas, bloqueio de cartas permanece ativo. Ausência de detecção não prova correção editorial.
2. **Cobertura de elenco — iniciada, incompleta.** Somente leitura de `cards`, comparar DC (todas as tropas/famílias/panteões solicitados), Marvel (entidades, facções e equipes solicitadas) e núcleos das demais 58 obras, com continuidade e evidências. Relatórios `artifacts/codex/roster-gaps*` distinguem conferido, possível lacuna e ainda não auditado. Sugestões em quarentena; nenhum insert ou deduplicação por nome.
3. **Evidências e geração — pendente.** Coletor offline-first com cache/TTL/rate-limit e quarentena de ambiguidade; fontes MediaWiki/Fandom, Jikan/AniList, RAWG e oficiais, respeitando escopo de continuidade. Pipeline para capas e cartas, lotes com checkpoint, validação, falhas por item e revisão. Prioridade global de capas. Implementação atual do gerador requer evidências manuais e não equivale à coleta ou geração em massa.
4. **Dossiês e publicação segura — pendente.** Contrato e migration aditiva `card_dossiers`/`card_relations`, índice de busca, perfis CHARACTER/BOSS/FORM/ITEM e matriz intelectual com nulos legítimos; auditor stdlib e testes. Plano de publicação exclusivamente dry-run de itens aprovados, diff e SQL/RPC idempotente com precondição MD5, backup/rollback e revisão antes de qualquer publicação futura. Piloto offline em Marvel, AOT e Bloodborne. Nenhuma migration executada em produção.

### Complemento de escopo de mídia, versões e expansão
Na fase 2, conferir os núcleos e variantes Marvel detalhados pelo usuário, Jujutsu Kaisen Modulo sob escopo próprio e as demais obras; candidatos sem correspondência ficam em quarentena, não são inserções. Na fase 3, além de evidências, coletar mídia em quarentena por fontes específicas (APIs comunitárias/oficiais e licenças revisáveis), verificando MIME, dimensão, proporção e SHA-256 por coleção, com cache/TTL, limite, retomada e backoff; nunca presumir canonicidade ou direito de uso de um resultado automático. Preparar jobs apenas com identidade e continuidade esclarecidas. O ambiente desta sessão só tem saída para GitHub e registries de pacotes, por isso fontes externas e provedores de IA não são acessíveis diretamente daqui.

Na fase 4, distinguir variações com `continuity_scope` e relações revisadas `alt_continuity_of`/`form_of`, sem associar automaticamente por nome; considerar Wolverine/Deadpool X-Force, Maestro, Loki Deus das Histórias e Ultimate/The Maker. Planejar em quarentena Kengan Ashura/Omega como prioridade, Conan, Red Sonja, Hellboy, Spawn, Baki e o sub-bloco Ultimate; sinopses propostas não significam liberação editorial ou direitos de uso.

**Progresso parcial da fase 4:** contrato local, migration proposta e auditor de dossiês foram criados; migration não executada nem validada em banco descartável. Publicador dry-run, política RLS final, piloto com fontes e testes de banco continuam pendentes.

**Atualização dos anexos:** capas do PDF importadas em nova versão, auditoria 60/60 sem alertas e trava de capas liberada no dry-run; cartas A-Train/Aang permanecem prioritárias. Guia de 60 obras extraído mas ainda falta comparação completa com snapshot. Implementados coletor MediaWiki offline-first em quarentena (demais provedores pendentes), plano inerte de atualização de sinopses com MD5 (não de dossiês) e piloto técnico de três envelopes, sem fonte canônica e sem aprovação editorial. Nenhum processamento em massa ou escrita no Supabase foi realizado.

**Atualização do lote:** adicionados adaptadores com IDs explícitos para Jikan, AniList, RAWG, TMDB e ComicVine e fallback MediaWiki; mocks cobrem adaptadores e fallback, sem testes de rede real. `run_batch.py` gera rascunhos locais retomáveis e prioriza A-Train/Aang. A auditoria de elenco 60/60, SuperHeroAPI, workflow opcional, manifesto/fontes completos e piloto de dossiês com evidências canônicas ainda não estão concluídos. Não liberar conectores Discord por causa desses avanços parciais.

**Atualização offline:** SuperHeroAPI implementada com chave de ambiente, URL pública separada fornecida pelo operador e testes mock; URL pública não é verificada contra a resposta. Workflow manual de lote criado, sem escrita em produção. A resposta à consulta integral de 4.231 cards foi truncada pelo conector; snapshot e comparação 60/60 continuam pendentes. Não considerar concluídos o piloto canônico nem o núcleo.

**Consulta paginada iniciada:** contagem somente leitura 4.231 cards / 60 coleções; uma página de 10 registros foi salva. O consolidador e comparador recusam um snapshot incompleto; nenhum relatório 60/60 foi produzido. Exige exportação de todas as páginas e revisão de ambiguidades, não considerar núcleo fechado.

**Exportador REST offline-first:** implementado GET paginado de cards e collections, validação de Content-Range/IDs e gravação atômica exclusiva; integrado opcionalmente no lote e workflow. Mock tests não comprovam acesso real, RLS ou consistência transacional. Primeiro bloco compacto de 15 coleções retornou truncado, por isso não houve snapshot integral ou relatório 60/60 nesta sessão; comparação nominal posterior continua sujeita a revisão humana.
