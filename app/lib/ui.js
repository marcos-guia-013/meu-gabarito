export const AREAS = {
  'ciencias-natureza': 'Ciências da Natureza',
  linguagens: 'Linguagens',
  'ciencias-humanas': 'Ciências Humanas',
  matematica: 'Matemática',
};

export const AREA_COR = {
  matematica: '#90abff',
  linguagens: '#f68d8e',
  'ciencias-humanas': '#ea9b55',
  'ciencias-natureza': '#79c57c',
  misto: '#9f75ff',
};

export const MATERIAS_POR_AREA = {
  'ciencias-natureza': [
    ['', 'Todas'],
    ['fisica', 'Física'],
    ['quimica', 'Química'],
    ['biologia', 'Biologia'],
  ],
  'ciencias-humanas': [
    ['', 'Todas'],
    ['historia', 'História'],
    ['geografia', 'Geografia'],
    ['filosofia', 'Filosofia'],
    ['sociologia', 'Sociologia'],
  ],
  matematica: [
    ['', 'Todas'],
    ['algebra', 'Álgebra e Funções'],
    ['geometria', 'Geometria'],
    ['estatistica', 'Estatística e Prob.'],
  ],
  linguagens: [
    ['', 'Todas (Port. + idioma)'],
    ['ingles', 'Inglês (só Q1–Q5)'],
    ['espanhol', 'Espanhol (só Q1–Q5)'],
  ],
};

export const MATERIA_LABEL = {
  fisica: 'Física',
  quimica: 'Química',
  biologia: 'Biologia',
  historia: 'História',
  geografia: 'Geografia',
  filosofia: 'Filosofia',
  sociologia: 'Sociologia',
  algebra: 'Álgebra e Funções',
  geometria: 'Geometria',
  estatistica: 'Estatística e Prob.',
  ingles: 'Inglês',
  espanhol: 'Espanhol',
};

export const ATALHOS_MATERIAS = [
  { nome: 'Matemática', area: 'matematica', materia: '', cor: '#90abff' },
  { nome: 'Linguagens', area: 'linguagens', materia: '', cor: '#f68d8e' },
  { nome: 'História', area: 'ciencias-humanas', materia: 'historia', cor: '#ea9b55' },
  { nome: 'Geografia', area: 'ciencias-humanas', materia: 'geografia', cor: '#c3b145' },
  { nome: 'Filosofia', area: 'ciencias-humanas', materia: 'filosofia', cor: '#c898ec' },
  { nome: 'Sociologia', area: 'ciencias-humanas', materia: 'sociologia', cor: '#ec8cbb' },
  { nome: 'Biologia', area: 'ciencias-natureza', materia: 'biologia', cor: '#79c57c' },
  { nome: 'Química', area: 'ciencias-natureza', materia: 'quimica', cor: '#2dcab3' },
  { nome: 'Física', area: 'ciencias-natureza', materia: 'fisica', cor: '#39c0ec' },
];

export const ANOS = Array.from({ length: 2025 - 2009 + 1 }, (_, i) => 2025 - i);

export const FONTES = [
  { id: 'auto', label: 'Automático (recomendado)' },
  { id: 'atlas', label: 'Atlas ENEM · Prova oficial (2016–2025)' },
  { id: 'enemdev', label: 'enem.dev · Texto + imagens (2009–2023)' },
  { id: 'maritaca', label: 'Maritaca · Texto + acessib. (2022–2024)' },
  { id: 'hf-challenge', label: 'ENEM Challenge · Texto (2009–2017)' },
];

export const DIF_LABEL = { facil: 'Fácil', media: 'Média', dificil: 'Difícil' };
export const LETTERS = ['A', 'B', 'C', 'D', 'E'];
