# Inventário de leitura — 17/12/2026

Projeto de produção `rrujnjraonckjdtpsfol`, consulta somente leitura. Os números são uma fotografia, não um snapshot transacional. `cards` não contém tipo `form`; formas podem ter outra representação e não foram classificadas aqui.

* 60 coleções ativas; 51 `collections.synopsis` não vazias (50 com 300–400 caracteres; uma com 183) e 9 vazias.
* 4.231 cartas, 3.955 ativas; 2 `cards.synopsis` não vazias e 4.229 vazias. Texto não vazio não significa validado. A contagem não inclui o Codex externo que não foi fornecido.
* 70 sinopses do documento: 52 IDs encontrados por igualdade exata, 8 sem ID e 10 IDs históricos não encontrados. Das 52, a auditoria local de candidatos reportou 1 alerta de tamanho (The Boys, 408 caracteres). Uma única candidata com ID exato corresponde a coleção de sinopse vazia no banco: Arcane. As 8 demais vazias têm candidatos sem ID e ficam em quarentena sem correspondência automática. A candidata de DC existe, mas o texto no banco deve ser preservado e o conflito revisado.
* A auditoria acima cobre as 52 candidatas, não o Codex completo nem os textos existentes no banco; não se deve confundir aprovação mecânica com revisão de cânone.
* `gacha_v2` em produção: `false` na consulta. Não altera nem certifica outras rotas ou flags.

## Cartas sem sinopse por coleção

Contagem total / ativas, baseada somente em `cards.synopsis` vazio ou nulo:

| ID | Total | Ativas |
|---|---:|---:|
| COL-01-AOT | 48 | 38 |
| COL-01-BCL | 56 | 50 |
| COL-01-BER | 52 | 45 |
| COL-01-BLC | 73 | 60 |
| COL-01-CSM | 52 | 50 |
| COL-01-DB | 105 | 98 |
| COL-01-DS | 43 | 33 |
| COL-01-FATE | 77 | 63 |
| COL-01-FMA | 38 | 30 |
| COL-01-HXH | 42 | 37 |
| COL-01-JJK | 46 | 40 |
| COL-01-JOJO | 51 | 45 |
| COL-01-MHA | 52 | 45 |
| COL-01-NRT | 116 | 104 |
| COL-01-OP | 124 | 104 |
| COL-01-OPM | 39 | 35 |
| COL-01-ROR | 30 | 30 |
| COL-01-SDS | 58 | 58 |
| COL-01-SL | 70 | 62 |
| COL-01-SS | 45 | 31 |
| COL-01-TG | 61 | 51 |
| COL-01-TOG | 66 | 55 |
| COL-01-VS | 50 | 41 |
| COL-01-YGO | 72 | 72 |
| COL-01-YYH | 53 | 49 |
| COL-02-BB | 67 | 46 |
| COL-02-CP77 | 75 | 70 |
| COL-02-DMC | 36 | 33 |
| COL-02-DS | 81 | 72 |
| COL-02-ER | 95 | 85 |
| COL-02-FF | 83 | 82 |
| COL-02-GOW | 65 | 62 |
| COL-02-LOL | 186 | 185 |
| COL-02-MH | 74 | 74 |
| COL-02-MK | 74 | 72 |
| COL-02-RE | 59 | 59 |
| COL-02-SF | 67 | 67 |
| COL-02-SKR | 66 | 64 |
| COL-02-SONIC | 51 | 51 |
| COL-02-TLOU | 40 | 38 |
| COL-02-WITCHER | 71 | 68 |
| COL-02-ZLD | 91 | 90 |
| COL-03-BOYS | 43 | 43 |
| COL-03-DC | 232 | 232 |
| COL-03-DUNE | 51 | 48 |
| COL-03-GOT | 73 | 72 |
| COL-03-HP | 81 | 80 |
| COL-03-LD | 26 | 26 |
| COL-03-LOTR | 86 | 84 |
| COL-03-MARVEL | 275 | 273 |
| COL-03-SW | 107 | 107 |
| COL-03-TF | 64 | 64 |
| COL-03-VAMP | 17 | 17 |
| COL-04-ARC | 39 | 38 |
| COL-04-AT | 62 | 61 |
| COL-04-ATLA | 50 | 49 |
| COL-04-BEN10 | 63 | 58 |
| COL-04-CASTLEVANIA | 57 | 57 |
| COL-04-HAZBIN | 42 | 40 |
| COL-04-INV | 61 | 60 |
