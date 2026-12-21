export const syntheticQuestions = {
  objective: {
    id: 'synthetic-objective-1', year: 2025, index: 1, institution: 'FUVEST', examType: 'FUVEST',
    context: 'Enunciado sintético para teste.', correctAlternative: 'B', providerId: 'fixture',
    alternatives: [{ letter: 'A', text: 'Opção um' }, { letter: 'B', text: 'Opção dois' }],
  },
  essay: {
    id: 'synthetic-essay-1', year: 2024, index: 2, institution: 'UNICAMP', examType: 'VESTIBULAR',
    responseKind: 'essay', responseInstructions: 'Responda em texto dissertativo.', providerId: 'fixture',
    context: 'Comando discursivo sintético.', rubric: [{ id: 'criterio-1', label: 'Clareza' }],
  },
  image: {
    id: 'synthetic-image-1', year: 2023, index: 3, institution: 'INEP', examType: 'ENEM', providerId: 'fixture',
    context: 'Texto antes da figura.', files: ['fixture://grafico.svg'], alternatives: [{ letter: 'A', text: 'Resposta' }], correctAlternative: 'A',
  },
  tableFormula: {
    id: 'synthetic-table-formula-1', institution: 'UECE', examType: 'VESTIBULAR', providerId: 'fixture',
    prompt: { blocks: [
      { type: 'text', id: 't1', text: 'Dados sintéticos:' },
      { type: 'table', id: 'tab1', headers: ['x', 'y'], rows: [['1', '2']] },
      { type: 'formula', id: 'f1', source: 'x^2 + y^2', format: 'latex' },
    ] },
    responseKind: 'numeric', numericAnswer: 5, unit: 'unidades',
  },
  multipleChoice: {
    id: 'synthetic-multiple-1', institution: 'UFPR', examType: 'VESTIBULAR', providerId: 'fixture',
    responseKind: 'multiple_choice', correctAlternative: ['A', 'C'],
    alternatives: [{ letter: 'A', text: 'Verdadeira 1' }, { letter: 'B', text: 'Falsa' }, { letter: 'C', text: 'Verdadeira 2' }],
  },
};

export const legacyRecords = {
  error: [{ id: '2019-questao-7', q: { id: '2019-enemdev-7', year: 2019, index: 7, providerId: 'enemdev', context: 'Texto sintético', alternatives: [{ letter: 'A', text: 'Opção' }], correctAlternative: 'A' }, marcada: 'B', nota: 'Rever conceito' }],
  history: [{ sessaoId: 'sessao-legada', questoesRegistradas: ['2019-enemdev-7'], questoesPorId: { '2019-enemdev-7': { marcada: 'B', correta: 'A' } } }],
  session: { sessao: { id: 'sessao-legada' }, questoes: [{ id: '2019-enemdev-7' }], resp: { 0: 'B' }, seg: 120 },
  favorites: [{ id: 'favorite-old-id', note: 'keep as opaque legacy value' }],
};
