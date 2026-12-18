# Dossiê de carta — contrato v1, proposta não aplicada

`docs/migrations/card_dossiers_v1.sql` é um artefato de planejamento, não foi executado. Exige revisão SQL/RLS, testes em banco descartável, avaliação de impacto dos gatilhos e verificação do backup/restore antes de eventual aprovação. RLS vem habilitada sem policies, negando acesso normal até uma política ser aprovada; não concede acesso nem publica dados. O rollback comentado é destrutivo e exige autorização e backup.

## Envelope

Cada dossiê identifica a carta existente por `card_id` (PK e FK, 1:1), `entity_kind` CHARACTER/BOSS/ITEM/FORM, `continuity_scope` não vazio, `schema_version` 1.0.0, `spoiler_level` 0..2, `data`, `evidence` com URL HTTPS e trecho, `editorial_status`, `review_required` (padrão verdadeiro) e `updated_at`. A validação de formato detalhado é responsabilidade do auditor local; checks SQL não substituem auditoria, revisão editorial ou fonte canônica. A atualização de `cards.name`/`cards.synopsis` e de `card_dossiers.data` atualiza o `search_vector` indexado (configuração simple) com nome, sinopse, `classification.species` e `classification.affiliations`.

## Perfis JSON

CHARACTER/BOSS requerem chaves: `classification` (species, archetype, alignment, affiliations), `lineage` (clã/família, pais/criadores, mentores/rivais, vínculos), `power_origin` (gênese, energia, resumo), `abilities` (tier, passivas, técnicas, equipamentos, custos), `chronicle` (origem, virada, estado), `background_training` (formação e especialidades) e `intellect_matrix`. Os blocos ainda não detalhados podem ser null quando não comprovados; strings placeholder como `desconhecido`, `n/a`, `tbd` não são aceitas.

`intellect_matrix` exige exatamente cinco chaves: `combat_tactics`, `strategic_vision`, `erudition_science`, `management_influence`, `ingenuity`. Cada eixo é null ou objeto com `score` inteiro 0..100 e `rationale` com 20..140 caracteres. Valores e justificativas são editoriais, não fatos automaticamente verificados.

FORM requer `base_card_id`, `transformation_trigger_cost`, `abilities_delta`, `chronicle_impact`. ITEM requer `artifact_origin`, `canonical_bearers`, `properties_and_effects`, `restrictions_or_costs`; é proibido inserir `lineage`, `background_training`, `intellect_matrix` em ITEM. As relações têm IDs existentes, tipo form_of, bearer_of, rival_of, mentor_of, ally_of ou alt_continuity_of, escopo, evidências e revisão obrigatória. Não inferir identidade, equivalência ou direção da relação apenas pelo nome. `continuity_scope` separa versões, por exemplo X-Force e Ultimate.

## Piloto offline previsto

Selecionar uma carta com fontes verificadas em cada uma das coleções Marvel (`COL-03-MARVEL`), Attack on Titan (`COL-01-AOT`) e Bloodborne (`COL-02-BB`); definir continuidade e spoilers antes de compor os três JSONs. Validar com `python scripts/codex/audit_dossier.py arquivo.json`, revisar fontes e escopo por humano, testar busca/relations e rollback em ambiente descartável. Não gerar nem aprovar perfis sem evidência; não executar publicação ou escala até o piloto ser aprovado.
