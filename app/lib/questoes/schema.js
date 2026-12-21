export const QUESTION_SCHEMA_VERSION = 1;

export const LICENSE_STATUSES = Object.freeze([
  'VERIFICADA',
  'PENDENTE',
  'RESTRITA',
  'BLOQUEADA',
]);

export const RESPONSE_KINDS = Object.freeze([
  'single_choice',
  'multiple_choice',
  'numeric',
  'short_text',
  'essay',
  'unclassified',
]);

const CONTENT_BLOCK_TYPES = new Set(['text', 'image', 'table', 'formula']);

export function validateCanonicalQuestion(question) {
  const issues = [];
  const issue = (path, message) => issues.push({ path, message });

  if (!question || typeof question !== 'object' || Array.isArray(question)) {
    return [{ path: '', message: 'A questão precisa ser um objeto.' }];
  }
  if (question.schemaVersion !== QUESTION_SCHEMA_VERSION) {
    issue('schemaVersion', `Versão esperada: ${QUESTION_SCHEMA_VERSION}.`);
  }
  if (typeof question.id !== 'string' || !question.id.trim()) issue('id', 'ID canônico obrigatório.');
  if (!Array.isArray(question.aliases)) issue('aliases', 'Aliases precisa ser uma lista.');
  else question.aliases.forEach((alias, index) => {
    if (!alias?.namespace || alias.value == null || String(alias.value) === '') {
      issue(`aliases.${index}`, 'Cada alias precisa de namespace e value.');
    }
  });
  if (!question.exam || typeof question.exam !== 'object') issue('exam', 'Identificação da prova obrigatória.');
  else {
    if (!question.exam.institution?.id) issue('exam.institution.id', 'ID da instituição obrigatório.');
    if (!question.exam.examId) issue('exam.examId', 'ID da prova obrigatório.');
    if (question.exam.year != null && (!Number.isInteger(question.exam.year) || question.exam.year <= 0)) issue('exam.year', 'Ano precisa ser um inteiro positivo ou null.');
  }
  if (!Array.isArray(question.prompt?.blocks)) issue('prompt.blocks', 'Enunciado precisa conter uma lista ordenada de blocos.');
  else question.prompt.blocks.forEach((block, index) => {
    if (!CONTENT_BLOCK_TYPES.has(block?.type)) issue(`prompt.blocks.${index}.type`, 'Tipo de bloco inválido.');
    if (block?.type === 'text' && typeof block.text !== 'string') issue(`prompt.blocks.${index}.text`, 'Texto do bloco obrigatório.');
    if (block?.type === 'image' && !block.asset?.uri) issue(`prompt.blocks.${index}.asset.uri`, 'Imagem precisa de URI de asset.');
    if (block?.type === 'table' && (!Array.isArray(block.headers) || !Array.isArray(block.rows))) issue(`prompt.blocks.${index}`, 'Tabela precisa de headers e rows.');
    if (block?.type === 'formula' && typeof block.source !== 'string') issue(`prompt.blocks.${index}.source`, 'Fórmula precisa de source textual.');
  });
  if (!RESPONSE_KINDS.includes(question.response?.kind)) issue('response.kind', 'Tipo de resposta inválido.');
  if (question.response?.kind === 'single_choice' && !question.response.options?.length) issue('response.options', 'Questão objetiva simples precisa de alternativas.');
  if (question.response?.kind === 'multiple_choice' && !question.response.options?.length) issue('response.options', 'Questão de múltipla seleção precisa de alternativas.');
  if (Array.isArray(question.response?.options)) {
    const ids = new Set();
    question.response.options.forEach((option, index) => {
      if (!option?.id) issue(`response.options.${index}.id`, 'Alternativa precisa de ID.');
      else if (ids.has(option.id)) issue(`response.options.${index}.id`, 'ID de alternativa duplicado.');
      else ids.add(option.id);
      if (!Array.isArray(option?.blocks)) issue(`response.options.${index}.blocks`, 'Alternativa precisa de blocos de conteúdo.');
    });
  }
  const expected = question.response?.expected;
  if (expected && ['single_choice', 'multiple_choice'].includes(expected.kind)) {
    if (expected.kind !== question.response.kind) issue('response.expected.kind', 'Tipo do gabarito objetivo precisa corresponder ao tipo de resposta.');
    if (!Array.isArray(expected.optionIds) || !expected.optionIds.length) issue('response.expected.optionIds', 'Gabarito objetivo precisa referenciar alternativas.');
    else expected.optionIds.forEach((id, index) => {
      if (!question.response.options?.some(option => option.id === id)) issue(`response.expected.optionIds.${index}`, 'Gabarito referencia alternativa inexistente.');
    });
  }
  if (question.response?.kind === 'numeric' && expected?.kind === 'numeric' && !['number', 'string'].includes(typeof expected.value)) {
    issue('response.expected.value', 'Resposta numérica precisa conter valor numérico ou textual.');
  }
  const classification = question.classification;
  if (classification != null && (!classification || typeof classification !== 'object' || Array.isArray(classification))) {
    issue('classification', 'Classificação pedagógica precisa ser um objeto.');
  } else if (classification) {
    for (const field of ['subjects', 'topics', 'subtopics', 'skills', 'competencies']) {
      if (classification[field] != null && !Array.isArray(classification[field])) issue(`classification.${field}`, 'Relacionamentos precisam ser listas.');
      for (const [index, item] of (Array.isArray(classification[field]) ? classification[field] : []).entries()) {
        if (!item?.id || !item?.label) issue(`classification.${field}.${index}`, 'Relacionamento precisa de ID e rótulo.');
      }
    }
    if (classification.prerequisites != null && !Array.isArray(classification.prerequisites)) issue('classification.prerequisites', 'Pré-requisitos precisam ser IDs em uma lista.');
  }
  if (question.pedagogy?.prerequisiteIds != null && !Array.isArray(question.pedagogy.prerequisiteIds)) {
    issue('pedagogy.prerequisiteIds', 'Pré-requisitos precisam ser IDs em uma lista.');
  }
  if (!LICENSE_STATUSES.includes(question.rights?.status)) issue('rights.status', 'Estado de licença inválido.');
  if (!Array.isArray(question.rights?.restrictions)) issue('rights.restrictions', 'Restrições precisam ser uma lista.');

  return issues;
}

export function isCanonicalQuestion(question) {
  return validateCanonicalQuestion(question).length === 0;
}

export function assertCanonicalQuestion(question) {
  const issues = validateCanonicalQuestion(question);
  if (issues.length) {
    const error = new Error(`Questão canônica inválida: ${issues.map(item => item.path).join(', ')}`);
    error.issues = issues;
    throw error;
  }
  return question;
}
