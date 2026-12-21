# Meu Gabarito

Plataforma gratuita de treino para o Enem (2009 a 2025) inspirada na experiência do EnemHub, com:

- **4 fontes gratuitas de questões** com alternância automática (fallback):
  1. **Atlas ENEM (INEP · 2016–2025):** recortes oficiais dos cadernos impressos, parâmetros TRI (Fácil/Média/Difícil), taxa nacional de acerto, competências/habilidades e reaplicações/PPL.
  2. **enem.dev (2009–2023):** questões estruturadas em texto + imagens.
  3. **Maritaca ENEM (2022–2024 · Apache 2.0):** dataset aberto no HuggingFace com figuras e descrições de acessibilidade.
  4. **ENEM Challenge (2009–2017):** reserva automática via HuggingFace Datasets Server.
- **Modo Estudo (correção na hora)** e **Modo Simulado (correção no final)**, com opção de **riscar alternativas**, **atalhos de teclado** (`A–E`, `Enter`, `←/→`), **zoom** nos recortes oficiais e botão direto para **videoaula do tópico no YouTube**.
- **Tema claro e escuro**, **plano diário** (`app/plano.json`), **redação** com cronômetro e 5 competências, **progresso** por área e dificuldade TRI, e **caderno de erros** com backup em JSON.

## Rodar no computador

```bash
npm install && npm run dev
```

Abra `http://localhost:3000`.

## Publicar na Vercel

Conecte o repositório no Vercel (`Add New > Project`) e clique em **Deploy**. O `package.json` fica na raiz.
