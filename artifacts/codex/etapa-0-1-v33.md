# Etapas 0 e 1 — auditoria parcial v3.3

**Referência:** 2026-12-19 13:14 UTC. **Estado geral: PARTIAL.** Consultas pontuais em `rrujnjraonckjdtpsfol`, não snapshot transacional. Produção somente leitura; nenhuma alteração de banco ou Storage foi executada. Não acessar arquivos de credenciais no Drive.

## Preparação e segurança — PARTIAL

O projeto aparece ACTIVE_HEALTHY. Consulta SELECT de 13:14 UTC retornou `gacha_v2=false`. Respeitar bloqueio da flag e quarentena para novas coleções. Repositório contém alterações locais anteriores: não foram descartadas ou substituídas. Foram localizados scripts de reconciliação, auditoria, geração, comparação, coleta e publicação inerte em `scripts/codex/`, além de serviços de catálogo, mídia, economia, flags, eventos e auditoria existentes; este levantamento não substitui uma auditoria completa de arquitetura.

O adendo menciona fatos supostamente pesquisados em 19/12: são insumos do usuário, não uma verificação independente nesta sessão. As fontes Fandom fornecidas são comunitárias; nem seus trechos, nem licença ou atualidade foram verificados. Não constituem, sozinhas, prova oficial de cânone.

## Estado consultado — PARTIAL

- 60 coleções, todas ativas; zero registros de coleção com IDs `COL-05-*` ou `COL-06-*` na tabela atual. Isso não prova inexistência de históricos em outras fontes.
- 4.231 cartas, 3.955 ativas e 276 inativas. Há 4.229 cartas sem sinopse.
- 323 formas, das quais 311 ativas. O modelo real é `card_forms.card_id` apontando para `cards.id`, não um campo `base_card_id` assumido. As consultas de junção detectaram zero formas sem carta-base e zero cartas sem coleção, no momento das consultas.
- 4.395 registros em `media_assets`; não se verificou integridade ou conteúdo de cada arquivo.
- 51 sinopses de coleção preenchidas e 9 vazias. Todas as 60 coleções têm `cover_url` não vazia; isso **não comprova** acessibilidade, imagem correta, integridade, dimensão ou licença.
- No SELECT por tipo/raridade verificaram-se 1.401 cartas com raridade nula (254 bosses, 977 characters, 170 items), 1.287 delas ativas. Isso é um sinal a revisar de acordo com as regras reais de publicação, não prova isolada de defeito.

## Sinopses de capa — PARTIAL

A consulta atual contradiz parte do adendo: os textos de Resident Evil, Lady Death e Transformers acima do limite eram **candidatos locais**; no banco os três estão vazios. As nove sinopses vazias de produção são `COL-01-YGO`, `COL-02-MH`, `COL-02-RE`, `COL-02-SF`, `COL-02-SONIC`, `COL-03-LD`, `COL-03-TF`, `COL-03-VAMP` e `COL-04-ARC`. `COL-03-DC` tem 183 caracteres e está fora de 300–400. Das demais 50 sinopses preenchidas, todas têm comprimento 300–400. Comprimento não é aprovação nem prova de qualidade.

O auditor textual detalhado em `auditoria-capas-v33.json` examina cada uma das 60 candidatas locais do PDF: zero alertas mecânicos, 60 `review_required=true` e zero concluídas. O relatório **não** audita as imagens nem diz que esses textos estão em produção. Corrigir um draft local não autoriza sobrescrever texto humano. Histórico e valores anteriores permanecem nos checkpoints; o plano de publicação existente é inerte e não executado.

## Ben 10 — PARTIAL, sem classificação canônica definitiva

A consulta por `COL-04-BEN10` retornou 63 cartas, 58 ativas. `card_forms` apresenta 69 formas ativas: 67 ligadas a `card_col_04_ben10_1` (Ben), uma a `card_col_04_ben10_2` (Gwen, Anodite) e uma a `card_col_04_ben10_3` (Kevin, Ultimate Kevin). Assim, os exemplos Gwen Anodite e Ultimate Kevin do adendo **já constam como formas**; Nemetrix também já consta como item. Albedo aparece em dois registros, um boss ativo e um character inativo; Vilgax em boss e character ativos; nomes coincidentes são indícios que exigem revisão de identidade e continuidade, não prova automática de duplicidade. XLR8 aparece tanto como carta ativa quanto como forma de Ben: requer classificação, não exclusão automática.

A busca exata no Drive encontrou `COL-BEN10_Ben-10.zip`, 6.588.832 bytes, criado em 2026-09-06; metadados do Drive informam SHA-256 `305ba243eebb82e445b1f7f4cf0a1ddc228de6ac36993de1162d4330b1bc1a98`. **O conteúdo não foi baixado nem o hash verificado localmente**; sem a listagem e o conteúdo, o diff do ZIP e a análise de hash das imagens estão bloqueados. Não confundir metadados de hash com verificação dos bytes.

## Ferramentas e testes — PARTIAL

Evoluído `audit_checkpoint.py` com opção `--detailed`: resultados por item distinguem alertas textuais, sinopse vazia, draft com revisão, status de aprovação desconhecido e conclusão limitada ao texto. O modo anterior permanece compatível. Termos narrativos de ataque/defesa sem número não são sinalizados como atributos; referências numéricas e siglas continuam requerendo revisão. A detecção é heurística e não garante ausência de falsos positivos/negativos. Comando reproduzível:

```sh
python scripts/codex/audit_checkpoint.py artifacts/codex/capas-60-diegeticas-v2.json --detailed
PYTHONPATH=.cache/codex-deps python -m unittest discover -s tests/codex -q
```

Resultado: 44 testes executados, quatro ignorados por dependência ausente. Não foram testadas chamadas de rede de provedores ou publicação. `build_jobs.py` e um fluxo completo de hash de origem e bloqueio transacional de alterações manuais ainda não foram implementados; o plano atual não deve ser confundido com publicador pronto.

## Bloqueios e sequência

1. **BLOCKED:** snapshot integral reproduzível de `collections`, `cards`, `card_forms`, `media_assets` e flags. O conector truncou tentativas anteriores de exportação integral; conforme orientação anterior, não insistir em paginação por ele. Exportador REST existente precisa ser executado pelo operador em ambiente com acesso, e não garante por si só snapshot transacional consistente. Ele ainda não cobre todas as tabelas deste escopo. Não considerar artefato anterior parcial um snapshot integral.
2. **BLOCKED:** baixar/inspecionar ZIP com segurança e comparar nomes e hashes contra registros e mídia reais. É necessário disponibilizar o ZIP no workspace ou um manifesto de hashes obtido pelo operador; verificar integridade, limites de descompressão e caminhos sem extração insegura.
3. **PARTIAL:** inspeção de esquema: foram identificadas as colunas das cinco tabelas principais; constraints, índices, funções, triggers, RLS, outras tabelas, duplicidades e formas de todas as coleções ainda exigem levantamento completo.
4. **NOT_AUDITED:** pesquisa sistemática e independente de fontes oficiais, licenças, mídias, quadrinhos e continuidades; todas as entidades fornecidas seguem pendentes de confirmação e comparação integral. Não criar entidades ou publicá-las.
5. **NOT_AUDITED:** etapas 2–11 como escopos integrais. Próximo passo é finalizar inventário seguro e artefatos completos antes de normalização/expansão, mantendo inspeções independentes em quarentena. Decisões de edição, aprovação e publicação pertencem ao proprietário.

## Complemento — paginação e revisão (19/12, 15:56 UTC)

A primeira página solicitada com `LIMIT 200` foi retornada com `truncated=true` e o meio omitido. Não foi consolidada nem tratada como completa. A transferência do volume total por respostas de ferramenta exigiria muitos lotes menores, e o exportador REST atual ainda não inclui `card_forms` e `media_assets`; portanto o snapshot integral continua **BLOCKED** nesta entrega. Consultas de contagem: collections 60, cards 4.231, card_forms 323, media_assets 4.395; `gacha_v2=false`. Consultas separadas não constituem visão transacional consistente.

`card_forms` tem colunas `id`, `card_id`, `name`, `rarity`, `image_url`, `description`, `order_index`, `is_active`, `created_at`, `updated_at`, `slug`, `synopsis`. A FK é `card_forms_card_id_fkey`: `card_id` referencia `cards(id)`, com ON UPDATE CASCADE e ON DELETE CASCADE. RLS está habilitada e não forçada: leitura pública para formas ativas cujas carta e coleção estejam ativas; leitura administrativa total e políticas administrativas para inclusão, edição e exclusão. Políticas por si só não demonstram privilégios efetivos ou comportamento de todas as funções.

Na execução anterior os quatro testes ignorados foram `MediaTests.test_disambiguation_and_duplicate`, `MediaTests.test_image_dimensions_and_mime`, `MediaTests.test_safe_url`, `ProviderTests.test_superheroapi_image_verified_in_quarantine`: faltava Pillow (`scripts/codex/requirements-media.txt`). Pillow foi instalado somente em `.cache/codex-deps`; na execução atual, 49 testes passaram sem ignorados, inclusive os 4 e os testes novos.

O conector informa suporte a ZIP binário, porém a resposta disponível nesta interface é inline/base64 e não fornece caminho no workspace; a transferência de 6,6 MB não foi tentada por essa via. Não alegamos que o conector não suporte ZIP. `scripts/codex/inspect_zip.py` permite ao operador produzir manifesto com hash e dimensões sem extrair, com limites e testes locais; o ZIP real ainda não foi inspecionado. Consulte `docs/codex-execucao-local.md` para o comando.

Adicionado `build_jobs.py`: aceita snapshot local explícito de valores e propostas com evidências, computa hash de origem, rejeita hash divergente e gera jobs sem publicação. Isso detecta divergência contra o snapshot passado **na execução**, não verifica automaticamente o banco vivo nem substitui uma pré-condição atômica na publicação. Ainda não integrado ao gerador; a publicação continua desabilitada.

O relatório `capas-prioritarias-revisao.md` registra textos reais lidos na consulta desta rodada e candidatos locais. A lista completa de cartas/formas de Ben 10 havia sido retornada na rodada anterior, mas não foi persistida como snapshot nesta sessão; cruzamento integral com evidências independentes, ZIP, fontes canônicas, coleta e licenças permanecem pendentes. O coletor existente é `collect_media_and_evidence.py`, com testes locais; não foi realizada coleta real nem entregue uma integração nova com todos os provedores solicitados.
