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
