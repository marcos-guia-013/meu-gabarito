const initialNodes = [
  { id: 'area:linguagens', parentId: null, type: 'area', label: 'Linguagens' },
  { id: 'area:ciencias-humanas', parentId: null, type: 'area', label: 'Ciências Humanas' },
  { id: 'area:ciencias-natureza', parentId: null, type: 'area', label: 'Ciências da Natureza' },
  { id: 'area:matematica', parentId: null, type: 'area', label: 'Matemática' },
  ...[
    ['portugues', 'Língua Portuguesa', 'linguagens'], ['literatura', 'Literatura', 'linguagens'],
    ['ingles', 'Inglês', 'linguagens'], ['espanhol', 'Espanhol', 'linguagens'], ['artes', 'Artes', 'linguagens'],
    ['educacao-fisica', 'Educação Física', 'linguagens'], ['historia', 'História', 'ciencias-humanas'],
    ['geografia', 'Geografia', 'ciencias-humanas'], ['filosofia', 'Filosofia', 'ciencias-humanas'],
    ['sociologia', 'Sociologia', 'ciencias-humanas'], ['biologia', 'Biologia', 'ciencias-natureza'],
    ['fisica', 'Física', 'ciencias-natureza'], ['quimica', 'Química', 'ciencias-natureza'],
    ['matematica', 'Matemática', 'matematica'],
  ].map(([id, label, area]) => ({ id: `subject:${id}`, parentId: `area:${area}`, type: 'subject', label })),
  { id: 'unit:matematica:geometria', parentId: 'subject:matematica', type: 'unit', label: 'Geometria' },
  { id: 'topic:matematica:geometria-espacial', parentId: 'unit:matematica:geometria', type: 'topic', label: 'Geometria espacial' },
  { id: 'subtopic:matematica:volume-solidos', parentId: 'topic:matematica:geometria-espacial', type: 'subtopic', label: 'Volume de sólidos' },
  ...['prisma', 'cilindro', 'cone', 'esfera'].map(label => ({
    id: `concept:matematica:${label}`, parentId: 'subtopic:matematica:volume-solidos', type: 'concept', label: label[0].toUpperCase() + label.slice(1),
  })),
  { id: 'unit:biologia:genetica', parentId: 'subject:biologia', type: 'unit', label: 'Genética' },
  { id: 'topic:biologia:hereditariedade', parentId: 'unit:biologia:genetica', type: 'topic', label: 'Hereditariedade' },
  { id: 'subtopic:biologia:primeira-lei-mendel', parentId: 'topic:biologia:hereditariedade', type: 'subtopic', label: 'Primeira Lei de Mendel' },
  { id: 'concept:biologia:cruzamentos-probabilidade', parentId: 'subtopic:biologia:primeira-lei-mendel', type: 'concept', label: 'Cruzamentos e probabilidade genética' },
  ...[
    ['unit:biologia:ecologia', 'subject:biologia', 'unit', 'Ecologia'],
    ['topic:biologia:cadeias-alimentares', 'unit:biologia:ecologia', 'topic', 'Cadeias alimentares'],
    ['topic:biologia:relacoes-ecologicas', 'unit:biologia:ecologia', 'topic', 'Relações ecológicas'],
    ['topic:biologia:ciclos-biogeoquimicos', 'unit:biologia:ecologia', 'topic', 'Ciclos biogeoquímicos'],
    ['subtopic:biologia:fluxo-energia', 'topic:biologia:cadeias-alimentares', 'subtopic', 'Fluxo de energia e níveis tróficos'],
    ['subtopic:biologia:relacoes-intra-interespecificas', 'topic:biologia:relacoes-ecologicas', 'subtopic', 'Relações intra e interespecíficas'],
    ['subtopic:biologia:ciclos-carbono-nitrogenio', 'topic:biologia:ciclos-biogeoquimicos', 'subtopic', 'Ciclos do carbono e do nitrogênio'],
    ['subtopic:biologia:segunda-lei-mendel', 'topic:biologia:hereditariedade', 'subtopic', 'Segunda Lei de Mendel'],
    ['unit:quimica:quimica-geral', 'subject:quimica', 'unit', 'Química geral'],
    ['topic:quimica:estequiometria', 'unit:quimica:quimica-geral', 'topic', 'Estequiometria'],
    ['subtopic:quimica:reagente-limitante', 'topic:quimica:estequiometria', 'subtopic', 'Reagente limitante e rendimento'],
    ['unit:quimica:quimica-organica', 'subject:quimica', 'unit', 'Química orgânica'],
    ['topic:quimica:funcoes-organicas', 'unit:quimica:quimica-organica', 'topic', 'Funções orgânicas'],
    ['subtopic:quimica:identificacao-funcoes', 'topic:quimica:funcoes-organicas', 'subtopic', 'Identificação de funções orgânicas'],
    ['unit:fisica:mecanica', 'subject:fisica', 'unit', 'Mecânica'],
    ['topic:fisica:cine-dinamica', 'unit:fisica:mecanica', 'topic', 'Cinemática e dinâmica'],
    ['subtopic:fisica:leis-newton', 'topic:fisica:cine-dinamica', 'subtopic', 'Leis de Newton'],
    ['unit:fisica:termologia', 'subject:fisica', 'unit', 'Termologia'],
    ['topic:fisica:calorimetria', 'unit:fisica:termologia', 'topic', 'Calorimetria'],
    ['subtopic:fisica:trocas-calor', 'topic:fisica:calorimetria', 'subtopic', 'Trocas de calor e mudanças de estado'],
    ['unit:matematica:algebra', 'subject:matematica', 'unit', 'Álgebra e funções'],
    ['topic:matematica:funcoes', 'unit:matematica:algebra', 'topic', 'Funções'],
    ['subtopic:matematica:funcao-afim-quadratica', 'topic:matematica:funcoes', 'subtopic', 'Funções afim e quadrática'],
    ['unit:matematica:estatistica', 'subject:matematica', 'unit', 'Estatística e probabilidade'],
    ['topic:matematica:estatistica-descritiva', 'unit:matematica:estatistica', 'topic', 'Estatística descritiva'],
    ['subtopic:matematica:medidas-tendencia', 'topic:matematica:estatistica-descritiva', 'subtopic', 'Média, mediana e moda'],
    ['unit:historia:brasil', 'subject:historia', 'unit', 'História do Brasil'],
    ['topic:historia:brasil-republica', 'unit:historia:brasil', 'topic', 'Brasil República'],
    ['subtopic:historia:era-vargas', 'topic:historia:brasil-republica', 'subtopic', 'Era Vargas'],
    ['unit:geografia:geografia-humana', 'subject:geografia', 'unit', 'Geografia humana'],
    ['topic:geografia:urbanizacao', 'unit:geografia:geografia-humana', 'topic', 'Urbanização'],
    ['subtopic:geografia:rede-urbana', 'topic:geografia:urbanizacao', 'subtopic', 'Rede e problemas urbanos'],
    ['unit:filosofia:etica', 'subject:filosofia', 'unit', 'Ética e filosofia política'],
    ['topic:filosofia:etica', 'unit:filosofia:etica', 'topic', 'Ética'],
    ['subtopic:filosofia:etica-antiga-moderna', 'topic:filosofia:etica', 'subtopic', 'Ética antiga e moderna'],
    ['unit:sociologia:cultura', 'subject:sociologia', 'unit', 'Cultura e sociedade'],
    ['topic:sociologia:cultura', 'unit:sociologia:cultura', 'topic', 'Cultura'],
    ['subtopic:sociologia:identidade-diversidade', 'topic:sociologia:cultura', 'subtopic', 'Identidade e diversidade cultural'],
    ['unit:portugues:leitura', 'subject:portugues', 'unit', 'Leitura e linguagem'],
    ['topic:portugues:generos-textuais', 'unit:portugues:leitura', 'topic', 'Gêneros textuais'],
    ['subtopic:portugues:argumentacao', 'topic:portugues:generos-textuais', 'subtopic', 'Argumentação e efeitos de sentido'],
    ['unit:literatura:brasileira', 'subject:literatura', 'unit', 'Literatura brasileira'],
    ['topic:literatura:movimentos', 'unit:literatura:brasileira', 'topic', 'Movimentos literários'],
    ['subtopic:literatura:modernismo', 'topic:literatura:movimentos', 'subtopic', 'Modernismo'],
    ['unit:ingles:reading', 'subject:ingles', 'unit', 'Leitura em língua inglesa'],
    ['topic:ingles:compreensao', 'unit:ingles:reading', 'topic', 'Compreensão de textos'],
    ['subtopic:ingles:inferencias', 'topic:ingles:compreensao', 'subtopic', 'Inferência e ideia principal'],
  ].map(([id, parentId, type, label]) => ({ id, parentId, type, label })),
];

const nodes = new Map(initialNodes.map(node => [node.id, Object.freeze({ ...node, aliases: [...(node.aliases || [])] })]));
const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

export function registrarNoTaxonomia(node) {
  if (!node?.id || !node?.label || !node?.type) throw new Error('Nó de taxonomia precisa de id, label e type.');
  if (nodes.has(node.id)) throw new Error(`ID de taxonomia já cadastrado: ${node.id}`);
  if (node.parentId && !nodes.has(node.parentId)) throw new Error(`Nó pai inexistente: ${node.parentId}`);
  const stored = Object.freeze({ ...node, aliases: [...(node.aliases || [])] });
  nodes.set(stored.id, stored);
  return stored;
}

export function obterNoTaxonomia(id) { return nodes.get(id) || null; }
export function listarTaxonomia({ parentId, type } = {}) {
  return [...nodes.values()]
    .filter(node => parentId === undefined || node.parentId === parentId)
    .filter(node => type === undefined || node.type === type)
    .map(node => ({ ...node, aliases: [...node.aliases] }));
}

export function descendentesTaxonomia(id) {
  if (!nodes.has(id)) return [];
  const result = [];
  const visit = parentId => {
    for (const node of nodes.values()) if (node.parentId === parentId) {
      result.push(node);
      visit(node.id);
    }
  };
  visit(id);
  return result.map(node => ({ ...node, aliases: [...node.aliases] }));
}

export function localizarNoTaxonomia(value, types = []) {
  if (!value) return null;
  const key = normalize(value);
  for (const node of nodes.values()) {
    if (types.length && !types.includes(node.type)) continue;
    if (normalize(node.id) === key || normalize(node.label) === key || node.aliases.some(alias => normalize(alias) === key)) return node;
  }
  return null;
}

export const taxonomyIdFor = Object.freeze({
  area: value => localizarNoTaxonomia(value, ['area'])?.id || null,
  subject: value => localizarNoTaxonomia(value, ['subject'])?.id || null,
  topic: value => localizarNoTaxonomia(value, ['unit', 'topic'])?.id || null,
  subtopic: value => localizarNoTaxonomia(value, ['subtopic'])?.id || null,
});
