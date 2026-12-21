# Arquitetura da Fase 2

## Provedores de questões

Cada fonte será registrada em `app/lib/questoes/providers.js`. A API central receberá os filtros, escolherá o provedor e converterá o retorno para o formato comum de `app/lib/questoes/normalize.js`.

Campos comuns:

- `id`, `index`, `year`
- `institution`, `examType`, `examLabel`
- `providerId`, `source`
- `area`, `materia`, `language`
- `context`, `alternatives`, `correctAlternative`
- `files`, `dificuldade`, `competencia`, `habilidadeTexto`

Para adicionar uma fonte:

1. Crie um módulo em `app/lib/questoes/providers/<instituicao>.js`.
2. Implemente `buscar(params)` e `normalizar(itemRaw)`.
3. Registre o provedor com instituição, tipo de prova e intervalo de anos.
4. Conecte o provedor à API central sem alterar os componentes de interface.
5. Adicione testes do filtro, da normalização e da indisponibilidade da fonte.

As integrações reais exigem licença ou autorização documental da fonte. Questões não devem ser inventadas.

## PostgreSQL / Neon

A migração futura poderá usar:

- `users`
- `study_attempts`
- `study_history`
- `error_notebook_items`
- `favorites`
- `essay_drafts`
- `study_plans`
- `study_plan_blocks`
- `video_progress`

A migração será feita em etapas: usuário novo optando por sincronização, cópia explícita das chaves existentes, resolução de conflitos por ID e desligamento gradual do `localStorage`.

Custos e autenticação serão avaliados antes da implementação. Nenhum dado será migrado ou sobrescrito automaticamente nesta fase.
