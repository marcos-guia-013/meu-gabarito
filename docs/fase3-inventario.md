# Fase 3 — Inventário técnico e proveniência (Etapa 0)

**Base:** `4c8456c98407d537702720a99e9904ab8202d29a`
**Escopo:** registro do estado real para orientar a migração sem mudar comportamento do produto.
**Status:** inventário inicial; pendente de revisão de direitos por fonte. Nenhuma ingestão, redistribuição de questão ou integração nova está autorizada por este documento.

## 1. Estado do código

### Contrato de questão observado

O contrato que chega hoje à interface é implícito em `app/lib/questoes/normalize.js`, não um schema validado. Campos centrais observados:

| Campo | Uso atual | Observação para evolução |
|---|---|---|
| `id` | Histórico e chave do item. Fallback deriva de provider/ano/índice. | Não é ID canônico entre provedores; preservar aliases ao migrar dados. |
| `index`, `year` | Numeração e rótulo ENEM. | Não identifica edição, fase, dia, caderno/cor ou aplicação de forma completa. |
| `institution`, `examType`, `examLabel` | Campos genéricos no normalizador. | API restringe runtime a INEP/ENEM; não há catálogo de instituições/provas. |
| `source`, `providerId` | Origem técnica. | Não contém URI/fingerprint do arquivo, versão, data de captura ou aviso de direitos. |
| `area`, `materia`, `language` | Filtros e visualização. | Área/matéria têm vocabulário local; assunto/subtópico não existe. Parte das matérias é aproximada. |
| `context`, `alternativesIntroduction`, `alternatives`, `files` | Conteúdo exibido por `Texto`, `Enunciado` e `QuestionCard`. | Não representa ordem de blocos de texto/imagem/tabela/fórmula. `files` é lista simples e `context` pode conter markdown básico. |
| `correctAlternative` | Correção automática. | Só representa resposta A–E; precisa de tipo de resposta para discursivas/numéricas. |
| `dificuldade`, `triB`, `taxaAcerto`, competência/habilidade | Feedback e alguns agregados. | Cobertura varia entre fontes; `triB` não é estimativa de nota TRI. |

Despacho real ocorre em `app/api/questoes/route.js` por condições para quatro funções. O registro `app/lib/questoes/providers.js` enumera cobertura por anos, mas não é a fonte única do dispatch. A API rejeita instituição/prova diferente de INEP/ENEM antes de chamar providers.

### Estado local e migração

Chaves encontradas em `app/lib/storage.js` e usos diretos:

| Chave | Conteúdo observado | Risco de migração |
|---|---|---|
| `mg-hist` | Sessões agregadas, respostas por questão, área, dificuldade e duração. | Referencia IDs atuais; sessão pode ser incremental e depois consolidada. |
| `mg-feitos` | Mapa de blocos de plano concluídos. | Sem versão/schema; chave usa data e índice do bloco. |
| `mg-redacoes` | Datas de conclusão, não textos/versionamento. | Não representa submissões; texto fica separado. |
| `meu-gabarito-erros` | Questão embutida, resposta marcada, metadados e nota. | Copia conteúdo inteiro no browser; pode ficar obsoleto e duplicar assets. |
| `meu-gabarito-sessao-ativa` | Sessão, questões, respostas, segundos e fim. | Estado transitório de formato não versionado; `beforeunload` é apenas proteção best-effort. |
| `mg-tema` | Preferência de tema. | Preferência simples; não é dado educacional. |
| `mg-redacao` | Texto único da redação atual. | Ao alternar tema, não há histórico individual do texto. Preservar em futura migração. |

`usarEstadoSalvo` lê no efeito e silencia falhas na gravação; outras áreas acessam `localStorage` diretamente. Backup aceita qualquer chave `mg-*` ou `meu-gabarito*` e a restauração grava valores importados sem validação de schema. Uma migração futura precisa validar e limitar o payload e ser explícita, idempotente e reversível.

### Cobertura de testes existente (não executada nesta etapa)

`tests/providers.test.js` cobre amostras mockadas de normalização/disponibilidade e alguns casos vazios; `tests/storage.test.js` cobre JSON local válido/inválido; há testes de estudo e questões. Não há teste de browser/integração real com portais, não há fixture de autorização/licença nem contrato completo para questão discursiva. Este inventário não afirma aprovação de build/testes.

## 2. Registro inicial de fontes

Estados de direitos abaixo descrevem evidência encontrada, não são parecer jurídico.

Os status são por fonte, não um bloqueio geral de desenvolvimento: **VERIFICADA** significa que licença/termo e escopo de uso foram revisados; **PENDENTE** que faltam termos, proveniência ou revisão; **RESTRITA** que há condições conhecidas limitando uso; **BLOQUEADA** que a atividade de publicação/redistribuição está suspensa até resolver uma proibição ou autorização ausente. Fixtures sintéticas, contratos e desenvolvimento desacoplado de conteúdo real continuam permitidos.

| ID | Responsável/origem | Formato/cobertura observados | Condição conhecida | Status | Decisão para Etapa 0 |
|---|---|---|---|---|
| `atlas` | Dataset `jpjunho/atlas-enem` no Hugging Face, baseado em material ENEM/INEP. | Adaptador lê JSON e URLs de recortes; cobertura registrada no app 2016–2025. | O acesso ao dataset não comprova licença de textos/imagens oficiais nem direitos de terceiros. | **PENDENTE** | Registrar versão, termos/licença e proveniência; não ampliar cópia/distribuição até revisão. |
| `enemdev` | Serviço de terceiros enem.dev. | API JSON consultada pelo adaptador; intervalo registrado 2009–2023. | Serviço não é API do INEP; termos, estabilidade, rate limit e reutilização devem ser confirmados no fornecedor. | **PENDENTE** | Verificar termos atuais e limites; considerar cache apenas conforme permissão. |
| `maritaca` | Dataset Maritaca AI no Hugging Face. | Arquivos JSONL; dataset card declara Apache-2.0; arquivos incluem questões, figuras e descrições; código limita anos a 2022–2024. | Licença declarada do dataset não demonstra automaticamente direitos sobre todas as obras/figuras incorporadas. O README do app cita Apache-2.0. | **RESTRITA** | Arquivar snapshot/card e identificar proveniência/direitos dos itens e figuras antes de tratar como autorização de redistribuição. |
| `hf-challenge` | Dataset ENEM Challenge de `eduagarcia` no Hugging Face. | Dados tabulares/Parquet acessados pelo endpoint Datasets Server; código suporta 2009–2017. | A interface Datasets Server não é licença. A página consultada não apresentou licença explícita no cabeçalho do dataset; isso não comprova autorização nem uma proibição específica. | **PENDENTE** | Confirmar licença e proveniência de conteúdo e gabarito antes de concluir autorização de publicação; desenvolvimento com fixtures sintéticas segue. |
| INEP oficial | Página Provas e Gabaritos. | Cadernos e gabaritos em PDF por edição. | Disponibilidade pública não equivale a autorização ampla de reprodução; cadernos podem conter obras licenciadas de terceiros. | **PENDENTE** | Fonte primária preferencial para validação; confirmar condições de reutilização antes de ingestão pública. |
| FUVEST/USP | Acervo oficial de vestibulares anteriores. | Provas e gabaritos em PDF. | Não foi confirmada API ou licença geral de republicação. | **PENDENTE** | Prioridade de contato/avaliação; sem integração antes de autorização. |
| COMVEST/Unicamp | Vestibulares anteriores, com provas e respostas esperadas/comentários. | Documentos oficiais por edição e fase. | Respostas esperadas/comentários também podem ter direitos próprios. | **PENDENTE** | Avaliar formatos de discursivas e condições de publicação. |
| VUNESP/UNESP | Portal oficial VUNESP e provas/gabaritos conforme concurso. | Arquivos variam por seleção/edição. | Sem API/licença geral confirmada. | **PENDENTE** | Inventariar URLs e termos antes de qualquer parser recorrente. |
| UERJ/DSEA | Portal Vestibular UERJ. | Materiais de edições e etapas; formato pode incluir discursivas. | Sem permissão geral confirmada. | **PENDENTE** | Identificar etapas e regras de cada edição. |
| NC/UFPR | Núcleo de Concursos UFPR. | Portal de concursos, editais e provas. | Sem API/licença geral confirmada. | **PENDENTE** | Verificar arquivo e edital por edição. |
| COPERSE/UFRGS | Página oficial COPERSE. | Provas anteriores/gabaritos, quando disponíveis. | Sem permissão geral confirmada. | **PENDENTE** | Confirmar URL vigente e condições do acervo. |
| COPEVE/UFAL | Comissão de concursos UFAL. | Portal de concursos e processos seletivos. | Nem todo processo equivale a vestibular próprio; sem API/licença geral confirmada. | **PENDENTE** | Distinguir prova própria de ingresso via ENEM/SiSU. |
| UNEAL | Portal institucional/processos seletivos. | Disponibilidade histórica não uniforme; endereço de vestibular testado anteriormente retornou 404. | Cobertura e condições não confirmadas. | **PENDENTE** | Não anunciar cobertura; localizar página vigente e documentos oficiais. |
| CEV/UECE | Comissão Executiva do Vestibular UECE. | Portal/arquivos de prova e gabarito em PDF; há páginas de download específicas. | PDF acessível não é API nem licença geral. | **PENDENTE** | Confirmar titularidade/termos e classificar fases/tipos de resposta. |
| Outros vestibulares (ITA, IME, PUCs, IFs e demais estaduais/federais) | Responsáveis, portais, formatos e cobertura variam por instituição. | Nenhuma fonte individual foi integrada ou validada nesta etapa. | Sem levantamento individual ou licença geral aplicável ao grupo. | **PENDENTE** | Manter como categoria de descoberta; abrir registro individual antes de ingestão ou divulgação de cobertura. |

### Referências de fonte verificadas

- [INEP — Provas e Gabaritos](https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos)
- [FUVEST — Acervo](https://www.fuvest.br/acervo-vestibular/)
- [COMVEST — Anos anteriores](https://www.comvest.unicamp.br/vestibulares-anteriores/)
- [NC/UFPR — Portal de concurso](https://servicos.nc.ufpr.br/PortalNC/Concurso?concurso=PS2025)
- [UFRGS — COPERSE](https://www.ufrgs.br/coperse/)
- [COPEVE/UFAL](https://copeve.ufal.br/index.php?opcao=concursos)
- [CEV/UECE — exemplo de página de download](https://www.cev.uece.br/download/vestibular-2010-2/)
- [Maritaca ENEM — dataset card/arquivos](https://huggingface.co/datasets/maritaca-ai/enem)
- [ENEM Challenge — dataset card/arquivos](https://huggingface.co/datasets/eduagarcia/enem_challenge)
- [Atlas ENEM — dataset](https://huggingface.co/datasets/jpjunho/atlas-enem)
- [YouTube — políticas para desenvolvedores](https://developers.google.com/youtube/terms/developer-policies/)

O dataset card atual do Maritaca declara `apache-2.0`; o ENEM Challenge exibe esquema/arquivos, mas não uma licença explícita no cabeçalho consultado. Para o player YouTube, usar embed oficial, atribuição/branding aplicável e respeitar as políticas de API; não oferecer recompensa por visualização nem condicionar reprodução a ações como curtir/inscrever-se.

## 3. Critérios para fechar Etapa 0

- Cada fonte tem um registro com responsável, URL primária, formatos, cobertura, licença/termos, escopo dos direitos, atribuição e data de verificação.
- `sem licença identificada` é estado explícito, não inferência de domínio público ou permissão.
- Contrato de questão documenta IDs/aliases e enumera campos obrigatórios e opcionais; contempla discursivas e blocos multimídia sem criar conteúdo.
- Formatos legados de localStorage e caminhos de importação/exportação estão inventariados antes de qualquer migração.
- Fixtures de teste são sintéticas ou têm autorização documentada; não introduzir corpus de prova em fixtures só para testar parsing.
- Nenhuma integração nova é ativada sem revisão dos direitos e aprovação editorial.

## 4. Próximo passo após esta etapa

Com este inventário revisado, a Etapa 1 deve propor e validar o contrato canônico com fixtures sintéticas, aliases para IDs legados e testes de compatibilidade. Não deve ampliar distribuição de questões enquanto as pendências de direitos permanecerem abertas.
