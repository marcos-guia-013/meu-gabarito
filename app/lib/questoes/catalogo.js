const instituicoes = [
  { id: 'inep', nome: 'INEP', pais: 'BR' },
  { id: 'fuvest', nome: 'FUVEST / USP', pais: 'BR' },
  { id: 'comvest', nome: 'COMVEST / UNICAMP', pais: 'BR' },
  { id: 'vunesp', nome: 'VUNESP', pais: 'BR' },
  { id: 'uerj', nome: 'UERJ', pais: 'BR' },
  { id: 'ufpr', nome: 'UFPR', pais: 'BR' },
  { id: 'ufrgs', nome: 'UFRGS', pais: 'BR' },
  { id: 'ufal', nome: 'UFAL', pais: 'BR' },
  { id: 'uneal', nome: 'UNEAL', pais: 'BR' },
  { id: 'uece', nome: 'UECE', pais: 'BR' },
  { id: 'ita', nome: 'ITA', pais: 'BR' },
  { id: 'ime', nome: 'IME', pais: 'BR' },
  { id: 'unb', nome: 'Universidade de Brasília', pais: 'BR' },
  { id: 'ufsc', nome: 'UFSC', pais: 'BR' },
];

const exames = [
  { id: 'enem', institutionId: 'inep', nome: 'ENEM', aliases: ['ENEM'], cadastrada: true, disponivel: true },
  { id: 'vestibular-fuvest', institutionId: 'fuvest', nome: 'Vestibular FUVEST', aliases: ['FUVEST'], cadastrada: true, disponivel: false },
  { id: 'vestibular-unicamp', institutionId: 'comvest', nome: 'Vestibular UNICAMP', aliases: ['UNICAMP', 'COMVEST'], cadastrada: true, disponivel: false },
  { id: 'vestibular-unesp', institutionId: 'vunesp', nome: 'Vestibular UNESP', aliases: ['UNESP', 'VUNESP'], cadastrada: true, disponivel: false },
  { id: 'vestibular-uerj', institutionId: 'uerj', nome: 'Vestibular UERJ', aliases: ['UERJ'], cadastrada: true, disponivel: false },
  { id: 'vestibular-ufpr', institutionId: 'ufpr', nome: 'Vestibular UFPR', aliases: ['UFPR'], cadastrada: true, disponivel: false },
  { id: 'vestibular-ufrgs', institutionId: 'ufrgs', nome: 'Vestibular UFRGS', aliases: ['UFRGS'], cadastrada: true, disponivel: false },
  { id: 'vestibular-ufal', institutionId: 'ufal', nome: 'Processos seletivos UFAL', aliases: ['UFAL'], cadastrada: true, disponivel: false },
  { id: 'vestibular-uneal', institutionId: 'uneal', nome: 'Processos seletivos UNEAL', aliases: ['UNEAL'], cadastrada: true, disponivel: false },
  { id: 'vestibular-uece', institutionId: 'uece', nome: 'Vestibular UECE', aliases: ['UECE'], cadastrada: true, disponivel: false },
  { id: 'vestibular-ita', institutionId: 'ita', nome: 'Vestibular ITA', aliases: ['ITA'], cadastrada: true, disponivel: false },
  { id: 'vestibular-ime', institutionId: 'ime', nome: 'Concurso de Admissão IME', aliases: ['IME'], cadastrada: true, disponivel: false },
  { id: 'vestibular-unb', institutionId: 'unb', nome: 'Vestibular UnB', aliases: ['UNB', 'UnB'], cadastrada: true, disponivel: false },
  { id: 'vestibular-ufsc', institutionId: 'ufsc', nome: 'Vestibular UFSC', aliases: ['UFSC'], cadastrada: true, disponivel: false },
];

export function listarInstituicoes() { return instituicoes.map(item => ({ ...item })); }
export function listarExames() { return exames.map(item => ({ ...item, aliases: [...item.aliases] })); }

export function obterInstituicao(id) {
  const key = String(id || '').trim().toLowerCase();
  return instituicoes.find(item => item.id === key || item.nome.toLowerCase() === key) || null;
}

export function obterExame(id, institutionId) {
  const key = String(id || '').trim().toLowerCase();
  return exames.find(item => item.institutionId === institutionId &&
    (item.id.toLowerCase() === key || item.nome.toLowerCase() === key || item.aliases.some(alias => alias.toLowerCase() === key))) || null;
}
