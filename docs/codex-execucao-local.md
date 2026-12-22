# Execução local — rascunhos em quarentena

Zero escrita no Supabase; nada aqui publica, altera flags ou comprova cânone/direitos. A máquina desta sessão só tem acesso aos domínios GitHub e registries de pacotes, portanto não foi possível fazer piloto real de MediaWiki nem de provedores de IA. O coletor cobre MediaWiki/Fandom e adaptadores para Jikan, AniList, RAWG, TMDB e ComicVine, com IDs explícitos. SuperHeroAPI também foi implementada; Openverse não foi implementado. Os adaptadores foram testados com mocks, não com APIs reais. A seleção de URLs, identidade, escopo e direitos é responsabilidade editorial; não há descoberta automática nem manifesto completo para o catálogo. Requer Python e `pip install -r scripts/codex/requirements-media.txt` (Pillow). Mantenha workdir e imagens fora do Git.

## Manifesto de coleta

Arquivo JSON: lista de objetos com `key`, `collection`, `name`, `type`, `continuity_scope`, `api_url` (URL HTTPS da API MediaWiki sem query), `page_title` (título exato revisado) e `needs_image` booleano. `key` é o ID lógico completo existente/explicitamente aprovado; não derivar de nome. `type` é COVER/CHARACTER/BOSS/ITEM/FORM. Identidade e continuidade não são validadas automaticamente. Obter fontes específicas de cada obra em ambiente com rede autorizada; escolha manualmente os hosts confiáveis e habilite-os com `--allow-host` repetido para API, página e imagem. O coletor nega redirecionamentos, URLs com credenciais e hosts/IPs não autorizados; não forneça hosts ou URLs não confiáveis. Cache inclui conteúdo e metadados, com TTL e hash. Limite global entre requisições, retry limitado e checkpoint atômico por item; imagens ficam por hash em `images/`, com verificação Pillow, MIME, tamanho mínimo 300x300, proporção e duplicata binária na mesma coleção. Itens ambíguos ou com falha ficam em quarentena e são tentados na retomada. A imagem é da página, não é necessariamente canônica, licenciada ou aprovada.

```sh
python scripts/codex/collect_media_and_evidence.py --manifest manifesto-revisado.json --workdir trabalho-local --allow-host HOST_DA_API --allow-host HOST_DA_IMAGEM --online
# Repetir para retomar com o manifesto idêntico:
python scripts/codex/collect_media_and_evidence.py --manifest manifesto-revisado.json --workdir trabalho-local --allow-host HOST_DA_API --allow-host HOST_DA_IMAGEM --online --resume
python scripts/codex/generate_drafts.py --checkpoint artifacts/codex/checkpoint-60-diegeticas-v2.json --jobs trabalho-local/jobs.json --output rascunhos-001.json --dry-run
# Remover --dry-run somente após revisão e configuração dos provedores por variáveis de ambiente;
# se restarem jobs, usar a saída anterior como --checkpoint e um novo nome de --output.
```

Este comando é uma base de execução em lote **não um workflow que garante 100% do catálogo**: falta manifesto de todas as 4.231 cartas, seleção de fontes por escopo, auditoria de elenco completa e adaptador Openverse e testes reais das outras APIs. Pode haver bloqueio por licenças, rede, cotas, ambiguidades ou falta de conteúdo. Não incluir dados sensíveis em URLs. Consulte as políticas dos provedores e obtenha permissão para uso das imagens.

## Plano de publicação inerte de sinopses

`publish_plan.py` aceita lista JSON com `table` (cards ou collections), `id`, `before` (string ou null), `expected_md5` (MD5 UTF-8 do valor anterior, ou null se SQL NULL), `after` e `review_required: false`. Ignora outros itens; rejeita IDs repetidos e hash divergente. O plano produz diff e SQL com condição MD5 e igualdade integral ao anterior, sem conexão e com ROLLBACK por padrão. Não insere registros e **não publica dossiês ou imagens**. O hash deve vir de um snapshot consistente e ser rechecado no momento de qualquer futura execução autorizada. Exemplo:

```sh
python scripts/codex/publish_plan.py --input itens-revisados.json --report plano.md --sql plano.sql
```

Inspecionar conflitos, permissões, efeitos de gatilhos e backup/restore em ambiente de teste. A existência de SQL não autoriza sua execução.

## Piloto técnico de dossiês

`artifacts/codex/piloto-dossiers-offline.json` contém três envelopes com IDs verificados por SELECT, um por obra solicitada. Todos os campos de lore e os cinco eixos estão nulos, o escopo de continuidade não foi determinado e a única evidência é a consulta do inventário, não uma fonte canônica. `python scripts/codex/audit_dossier.py artifacts/codex/piloto-dossiers-offline.json` passa a validação estrutural; isso **não aprova o conteúdo editorial**. Exige fontes independentes, escopo exato, preenchimento e revisão antes de uso.


## Lote retomável com fontes selecionadas

`run_batch.py` faz coleta e geração local, com checkpoint por item e prioridade para A-Train e Aang, respeitando o bloqueio global de capas. A opção `--collection` limita apenas a seleção; `--max-items` limita cada execução; `--resume` usa estado existente e verifica hash do manifesto e do checkpoint inicial. `--dry-run` não cria diretórios, não acessa rede e não gera textos. Para execução real, montar primeiro um manifesto de IDs de cartas e fontes revisadas; exemplos de `sources` são `[{"provider":"jikan","id":1,"kind":"anime"}]`, `[{"provider":"anilist","id":1,"kind":"ANIME"}]`, `[{"provider":"rawg","id":1}]`, `[{"provider":"tmdb","id":1,"kind":"movie"}]`, `[{"provider":"comicvine","id":1,"kind":"character"}]` ou `[{"provider":"mediawiki","api_url":"https://HOST/api.php","page_title":"TÍTULO"}]`. Várias fontes são tentadas em ordem; inclua IDs exatos conhecidos, não exemplos, e autorize também os hosts das páginas e imagens. Variáveis opcionais por provedor: `RAWG_API_KEY`, `TMDB_API_KEY`, `COMICVINE_API_KEY` e credenciais do gerador. URL com query é rejeitada nas evidências/imagens persistidas; solicitações de API podem incluir credencial, não registrada no checkpoint. Não ligue `set -x` nem registre URLs de solicitação.

```sh
python scripts/codex/run_batch.py --manifest manifesto-revisado.json --checkpoint artifacts/codex/checkpoint-60-diegeticas-v2.json --workdir lote-local --collection COL-03-MARVEL --max-items 10 --dry-run
# Execução real: adicionar --online e --allow-host para cada domínio de API, página e imagem revisado;
# usar --resume nas retomadas com o mesmo manifesto e checkpoint inicial.
python scripts/codex/publish_plan.py --input itens-revisados.json --report plano.md --sql plano.sql --dry-run
```

Ainda **não há três comandos prontos que concluam o piloto canônico ou 100% do catálogo**: faltam manifesto de identidades/fontes confiáveis, validação do elenco completo, adaptador de geração de dossiês e fontes canônicas verificadas. O piloto de dossiês existente é estrutural apenas. O planejamento de publicação continua limitado a sinopses; a opção `--dry-run` é explícita, mas o programa nunca publica. Há workflow manual para coleta ou geração de sinopses; ele não cria dossiês canônicos nem supre os insumos ausentes.


## Roteiro operacional fora do sandbox (insumos revisados obrigatórios)

Instale as dependências com `python -m pip install -r scripts/codex/requirements-media.txt`. Configure **no ambiente local**, ou em Secrets do GitHub, `SUPERHERO_API_KEY` e/ou as demais chaves necessárias, e as chaves dos provedores de geração. Não passe chaves como argumentos, não as inclua no manifesto e não ligue rastreamento de shell. O adaptador SuperHeroAPI exige `{"provider":"superheroapi","id":42,"public_url":"https://HOST/PAGINA"}`: o ID e URL são apenas exemplo de formato. A URL pública deve ser escolhida pelo operador para o registro correto e autorizada com `--allow-host`; ela **não é verificada automaticamente contra a resposta da API**, e não se salva a URL autenticada. Todos os resultados continuam em quarentena.

Antes dos comandos abaixo: prepare `piloto-manifesto.json` com os IDs, escopos e fontes verificáveis das 3 coleções, `catalogo-manifesto.json` com as cartas selecionadas (incluindo A-Train e Aang), `piloto-dossiers-revisao.json` com os três dossiês efetivamente preenchidos a partir das evidências, e `itens-aprovados.json` com os snapshots/hashes e aprovações exigidos pelo publicador. Não existem ainda arquivos verificados prontos nem gerador de dossiês; conferir nomes, citações, direitos de uso e continuidade manualmente. Os comandos seguintes são exatos **para manifestos que usam exclusivamente os hosts indicados**; se as fontes revisadas usarem outros domínios, autorize cada domínio adicional. Nunca autorize hosts não confiáveis.

```sh
# (a) Coleta evidências/imagens e valida os dossiês preenchidos manualmente
python scripts/codex/collect_media_and_evidence.py --manifest piloto-manifesto.json --workdir piloto-local --allow-host en.wikipedia.org --allow-host upload.wikimedia.org --online && python scripts/codex/audit_dossier.py piloto-dossiers-revisao.json
# (b) Gera o primeiro lote; A-Train/Aang têm prioridade caso constem no manifesto
python scripts/codex/run_batch.py --manifest catalogo-manifesto.json --checkpoint artifacts/codex/checkpoint-60-diegeticas-v2.json --workdir lote-local --max-items 10 --allow-host en.wikipedia.org --allow-host upload.wikimedia.org --online
# (c) Gera diff e SQL inerte, com ROLLBACK e condição MD5
python scripts/codex/publish_plan.py --input itens-aprovados.json --report plano.md --sql plano.sql --dry-run
```

Para retomar (a) ou (b), repita seu comando com `--resume`; os manifestos e checkpoint inicial precisam ser idênticos. O comando (b) requer provedor de texto configurado e rede permitida. A geração não certifica que as fontes demonstram o texto e não aprova dossiês. Não publique sem revisão e backup.

### Actions manual

`.github/workflows/codex-batch.yml` aceita `collection`, `max_items`, `mode`, `dry_run`, `manifest_path` e `resume_run_id`. O manifesto revisado deve existir no checkout, sem credenciais. Em Secrets, `CODEX_ALLOWED_HOSTS` contém hosts separados por espaço; demais Secrets têm os nomes das variáveis mencionadas acima. `dry_run` não consulta provedores nem produz rascunhos; modo `collect` só coleta, `generate` coleta e gera. Para retomar, informe o ID de uma execução anterior do mesmo repositório e um manifesto/checkpoint idêntico; o artifact `codex-batch` contém estado e mídia em quarentena, não o cache. Exporte/baixe o artifact antes da expiração de 7 dias e revise direitos antes de compartilhar imagens. O workflow não altera o banco e não fecha a auditoria, cria dossiês ou garante cobertura completa.

## Consolidação das páginas de cards (pendente nesta sessão)

O conector só retorna texto por chamada; a primeira página salva em `artifacts/codex/snapshot-parcial-pagina-000.json` contém apenas 10 das 4.231 linhas e **não** é um snapshot consolidado. Para um snapshot coerente, preferir exportação em uma transação `REPEATABLE READ READ ONLY` com cursor, ordenando por `id COLLATE "C"` e selecionando somente `id, collection_id, name, is_active, entity_type`. Se a ferramenta fizer páginas em transações separadas, valide também mudanças concorrentes e limites de página; contagem e ordem sozinhas não garantem consistência transacional. Salve cada página como lista JSON; não acrescente nem infira registros.

```sh
python scripts/codex/assemble_snapshot.py pagina-*.json --output snapshot-cards-completo.json
python scripts/codex/compare_guide.py --snapshot snapshot-cards-completo.json --guide artifacts/codex/guia-elenco-60-extraido.json --output comparacao-nominal.json
```

O consolidador exige 4.231 IDs únicos, ordenação UTF-8 C e 60 coleções; rejeita incompletude. O comparador confere IDs de coleção completos e separa candidatos nominais encontrados de referências não identificadas em quarentena. Ele **não** conclui que uma referência não identificada está ausente, nem resolve equipes, aliases, versões, traduções e escopo sem revisão. É necessária revisão do resultado e consolidação manual no relatório de lacunas.

## Exportação REST paginada e comparação — opção autônoma

`scripts/codex/export_snapshot.py` usa somente GET para `cards` e `collections`, em páginas `Range` de até 1.000 linhas com `Prefer: count=exact`, e verifica `Content-Range`, número de registros, IDs únicos e integridade entre tabelas. Grava um único JSON novo por link atômico sem substituir histórico. A chave deve possuir **somente leitura** e acesso RLS apropriado; não imprima nem compartilhe credenciais. `SUPABASE_URL` e `SUPABASE_KEY` são lidas exclusivamente do ambiente. O código não faz chamadas de escrita, mas uma chave excessivamente privilegiada continua sendo perigosa: prefira credenciais de menor privilégio.

As páginas e as duas tabelas são requisições independentes, não uma transação consistente. `Content-Range` comprova apenas a contagem visível à chave naquele momento; RLS ou modificações concorrentes podem produzir snapshot incompleto/inconsistente mesmo com contagem estável. Execute em janela estável e compare com contagem/versão de uma fonte autorizada. O comparador exige as 4.231 cartas e 60 coleções históricas e rejeita divergências; se os dados mudarem, recalcule/revise os critérios antes de prosseguir. A consulta solicitada para `cards` não traz tipo; o comparador usa `unknown`, não infere `entity_type` por nome ou ID.

Em uma máquina com rede autorizada, após instalar dependências e configurar `SUPABASE_URL`, `SUPABASE_KEY`, chaves de provedor e um `manifesto-revisado.json` com fontes/hosts aprovados, a seguinte cadeia única exporta, gera uma comparação nominal em arquivos novos e inicia um lote local:

```sh
mkdir -p codex-local && python scripts/codex/export_snapshot.py --output codex-local/snapshot.json && python scripts/codex/compare_guide.py --snapshot codex-local/snapshot.json --guide artifacts/codex/guia-elenco-60-extraido.json --output codex-local/roster-gaps.json --report codex-local/roster-gaps-report.md && python scripts/codex/run_batch.py --manifest manifesto-revisado.json --checkpoint artifacts/codex/checkpoint-60-diegeticas-v2.json --workdir codex-local/lote --max-items 10 --online --allow-host en.wikipedia.org --allow-host upload.wikimedia.org
```

Altere os hosts apenas para os efetivamente necessários e revisados para as fontes do manifesto. O comparador gera **candidatos e ambiguidades**, não um inventário canônico fechado: seus trechos compostos, aliases e equipes precisam de revisão; ausência de correspondência exata não é ausência comprovada. JJK Modulo fica em quarentena. Os arquivos existentes `artifacts/codex/roster-gaps*` não são sobrescritos; revise os novos antes de consolidar. A execução pode enviar dados do manifesto a provedores externos; não inclua segredos nos dados enviados.

Também é possível pedir exportação antes do lote com `run_batch.py --export-snapshot codex-local/snapshot.json --online ...`; `--dry-run` apenas informa a intenção, sem rede. No workflow manual, marque `export_snapshot` e configure os Secrets `SUPABASE_URL` e `SUPABASE_KEY`; a saída é incluída no artifact em quarentena. O workflow não executa a comparação automaticamente. Nenhum fluxo executa SQL, publica ou altera flags.

### Inspeção local de ZIP e preparação de jobs (sem publicação)

Instale as dependências de `scripts/codex/requirements-media.txt` em ambiente isolado. Em seguida, execute `python scripts/codex/inspect_zip.py CAMINHO/arquivo.zip --output manifesto-novo.json`. O manifesto traz SHA-256 do arquivo e de cada entrada, nome, dimensões e formato; o ZIP não é extraído. A saída precisa ser nova. O utilitário impõe limites de tamanho, rejeita caminhos inseguros, duplicados, links e arquivos criptografados. Imagens decodificadas ainda necessitam revisão de identidade e licença. A ferramenta não baixa arquivos nem acessa o Supabase.

`python scripts/codex/build_jobs.py --snapshot snapshot-valores.json --proposals propostas.json --dry-run`: snapshot é objeto ID para string de sinopse ou null, propostas exigem key, type, operation (`generate` ou `rewrite`) e evidence com URLs HTTPS e trechos. Para gravar localmente use `--output jobs-novo.json` no lugar de `--dry-run`. O SHA-256 representa o valor JSON de origem (preservando diferença entre null e string vazia). `expected_source_sha256` opcional rejeita mudanças frente ao snapshot informado. Jobs não são diretamente integrados ao gerador nem autorizam publicação; toda futura escrita exige comparar o valor atual numa operação transacional com pré-condição atômica e parar em caso de conflito humano.

Arquivos novos usam hard link exclusivo quando disponível; em Termux sem `os.link`, usam criação `O_EXCL`, modo 0600 e fsync. Essa alternativa impede sobrescrita concorrente, mas **não é publicação atômica**: leitores podem ver conteúdo parcial e um crash pode deixar arquivo incompleto. Remova/revise manualmente arquivos incompletos antes de retomar.

O novo snapshot REST acrescenta `cards.synopsis`, `cards.entity_type`, `collections.is_active` e `card_forms` (id, card_id, name, is_active, synopsis). São leituras paginadas independentes, sujeitas a RLS/concorrência; exporte para arquivo novo. Snapshots antigos não possuem essas chaves e não passam no validador novo; mantenha-os preservados e gere outro, sem sobrescrever.
