# Cobertura de elenco — relatório parcial, 17/12/2026

**Não é uma auditoria completa.** Leitura do projeto de produção; nenhuma escrita. Em DC existem 232 cartas ativas; em Marvel 275 cartas, 273 ativas. A busca direcionada e os nomes, grupos e candidatos aparecem em `roster-gaps.json`. Um nome encontrado não comprova identidade, grupo ou continuidade; a falta de um alias consultado não prova ausência sob outro nome. Sugestões ficam em quarentena para validação e aprovação, sem criação de cartas.

## DC — resultados parciais
Os sete Perpétuos foram encontrados pelo nome. Encontrados também representantes de várias tropas e os dois Besouros Jaime e Ted. Não foram encontrados pelos aliases consultados Arkillo, Dan Garrett, Black Beetle, Savitar, Godspeed, Bizarro, Bizarro Girl, Batzarro, Cassie Sandsmark, Yara Flor, Hippolyta, Nubia, Antiope, Dinah Drake, Lady Blackhawk, Giovanni Zatara, Kismet, Amethyst, Klarion, Mordru, Wotan, Child e Gabriel Hornblower. **Não confirmar como lacunas definitivas sem pesquisar aliases, formas e continuidade.**

Kyle Rayner e o anel branco aparecem separadamente: a forma White Lantern e a Entidade da Vida não foram confirmadas. Black Canary não identifica qual Dinah. É necessário verificar os panteões romanos, a cobertura integral dos núcleos e as variantes/aliases; a relação completa dos nomes retornados por grupos está no JSON.

## Marvel — resultados parciais
Foram encontrados representantes por nome de entidades cósmicas, Vingadores, mutantes, Quarteto Fantástico, Guardiões, Defensores, Inumanos, Eternos, Asgardianos, Aranhaverso, simbiontes e arautos. Isto **não comprova cobertura completa dos grupos**. A auditoria por facção, especialmente Irmandade, Clube do Inferno, Celestiais e Beyonders, e a checagem de Death continuam pendentes.

## Demais obras
As outras 58 coleções ainda não foram auditadas por núcleos, e seu número de cartas não demonstra presença de personagens centrais. Contagens por obra em `docs/inventario-supabase-2026-12-17.md`. É necessária uma segunda etapa de extração paginada e comparação documentada com fontes canônicas e escopos aprovados.

## Complemento Marvel e Jujutsu Kaisen Modulo
Uma consulta direcionada adicional conferiu nomes de 91 registros Marvel (incluindo falsos positivos) e está resumida em `marvel.complemento_2026_12_17` no JSON. A entidade Death foi localizada. As listas de candidatos sem correspondência por alias **não são ausência confirmada**; exigem consulta por aliases adicionais, escopo e fonte. Por exemplo, Ghost Rider não prova Ghost, e Wolverine não prova Wolverine X-Force. Mesmo quando a entidade já existe, não se cria automaticamente nova versão.

Em JJK foram lidos os 46 nomes. A tabela consultada não contém campo de continuidade, de modo que não se pode concluir a cobertura de `Jujutsu Kaisen Modulo` a partir dos nomes; obter fonte oficial e revisar o elenco permanece pendente. As demais obras seguem pendentes.

## Guia anexado pelo usuário
O anexo recebido é `Auditoria_Completa_60_Obras.pdf` (não um Markdown). As 60 seções por ID completo foram extraídas em `guia-elenco-60-extraido.json`; o guia contém equipes, personagens, versões e itens como referências não verificadas. **Ainda não foi comparado a um snapshot completo de `cards`**. Não se deve interpretar itens não analisados como lacunas confirmadas. Permanecem necessárias extração estruturada/aliases, snapshot paginado, conferência de versões, escopo e evidências, inclusive JJK Modulo; nada foi criado no banco.

### JJK Modulo — pesquisa adicional
Um SELECT somente leitura de `cards` para `COL-01-JJK` com `name ~* '(tsurugi|yuka|maru|cross|dabura)'` retornou zero linhas. Isso é apenas ausência sob esses termos, não prova de ausência sob outros nomes, nem prova de canonicidade; revisar fontes, aliases e continuidade antes de propor inclusão.

### Tentativa de snapshot integral
A consulta somente leitura dos campos `id`, `collection_id`, `name`, `is_active`, `entity_type` retornou contagem de 4.231 registros, mas a resposta do conector foi truncada. Não foi salva como snapshot nem usada como se fosse completa. Ainda é necessário obter/exportar todas as páginas de resultados e validar completude antes de comparar as 60 seções. Não há conclusão 60/60.

### Início da exportação paginada
Nova consulta de contagem retornou 4.231 registros e 60 `collection_id` distintos. A primeira página de 10 linhas (`ORDER BY id LIMIT 10 OFFSET 0`) foi transcrita para `snapshot-parcial-pagina-000.json` e não deve ser tratada como snapshot integral. `assemble_snapshot.py` recusou produzir um snapshot com apenas 10/4.231; `compare_guide.py` também recusou comparar o parcial. Ainda faltam exportar e conferir todas as demais páginas. As consultas por OFFSET executadas separadamente não constituem snapshot transacional; verifique alterações concorrentes e consistência de ordenação/contagem antes de usar o consolidado.

### Tentativa compacta de 15 obras
A consulta solicitada com `json_agg(json_build_array(id,name,is_active))` para o primeiro bloco de 15 coleções também foi truncada pelo conector. Conforme solicitado, não foram feitas mais consultas em páginas para contornar o limite. O snapshot integral e a auditoria 60/60 não foram produzidos. Implementado `export_snapshot.py` para execução externa por REST, com testes mock; vide `docs/codex-execucao-local.md`.
