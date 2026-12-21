import { QUESTION_SCHEMA_VERSION, validateCanonicalQuestion } from './schema.js';
import { taxonomyIdFor, localizarNoTaxonomia } from '../pedagogia/taxonomia.js';

const LICENSE_STATUSES = new Set(['VERIFICADA', 'PENDENTE', 'RESTRITA', 'BLOQUEADA']);

function legacyAlias(raw, namespace = 'legacy') {
  const value = raw?.id || (raw?.year != null && raw?.index != null ? `${raw.year}-${raw.index}` : null);
  return value == null ? [] : [{ namespace: raw?.providerId || raw?.source || namespace, value: String(value) }];
}

function textBlocks(raw) {
  const blocks = [];
  const usedImages = new Set();
  const context = typeof raw?.context === 'string' ? raw.context : '';
  const imagePattern = /!\[([^\]]*)\]\(([^)]+)\)/g;
  let cursor = 0;
  let match;
  let textIndex = 0;
  while ((match = imagePattern.exec(context))) {
    if (match.index > cursor) {
      blocks.push({ type: 'text', id: `context-${++textIndex}`, text: context.slice(cursor, match.index), format: 'plain' });
    }
    const uri = match[2].trim();
    blocks.push({ type: 'image', id: `context-image-${blocks.length + 1}`, asset: { uri }, alt: match[1] || null });
    usedImages.add(uri);
    cursor = imagePattern.lastIndex;
  }
  if (cursor < context.length) blocks.push({ type: 'text', id: `context-${++textIndex}`, text: context.slice(cursor), format: 'plain' });
  if (typeof raw?.alternativesIntroduction === 'string' && raw.alternativesIntroduction) {
    blocks.push({ type: 'text', id: 'alternatives-introduction', text: raw.alternativesIntroduction, format: 'plain' });
  }
  for (const [index, uri] of (Array.isArray(raw?.files) ? raw.files : []).entries()) {
    if (typeof uri === 'string' && uri && !usedImages.has(uri)) blocks.push({ type: 'image', id: `legacy-image-${index + 1}`, asset: { uri }, alt: null });
  }
  return blocks;
}

function refs(values, fallback, type) {
  const list = Array.isArray(values) ? values : fallback ? [fallback] : [];
  return list.map(value => {
    if (typeof value === 'string') {
      const node = localizarNoTaxonomia(value, type ? [type] : []);
      return { scheme: 'meu-gabarito', id: node?.id || value, label: node?.label || value };
    }
    if (!value || typeof value !== 'object' || !value.id) return null;
    return { scheme: value.scheme || 'meu-gabarito', id: String(value.id), label: String(value.label || value.id) };
  }).filter(Boolean);
}

function uniqueIds(...values) {
  return [...new Set(values.flatMap(value => Array.isArray(value) ? value : []).filter(value => typeof value === 'string' && value))];
}

export function adaptLegacyQuestion(raw = {}, options = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { value: null, sourceFormat: 'legacy-question', sourceKey: options.sourceKey || null, conversionStatus: 'failed', warnings: ['Registro legado não é um objeto.'], raw };
  }

  const sourceId = raw.providerId || raw.source || raw.fonte || options.providerId || 'desconhecida';
  const institutionId = String(raw.institution || raw.instituicao || options.institution || 'INEP').toLowerCase();
  const examId = String(raw.examType || raw.tipoProva || options.examId || 'ENEM').toLowerCase();
  const alternatives = Array.isArray(raw.alternatives) ? raw.alternatives : [];
  const optionsList = alternatives.map((alternative, index) => ({
    id: String(alternative?.letter || alternative?.id || `option-${index + 1}`),
    label: alternative?.letter == null ? null : String(alternative.letter),
    blocks: [
      ...(alternative?.text ? [{ type: 'text', id: `option-${index + 1}-text`, text: String(alternative.text), format: 'plain' }] : []),
      ...(alternative?.file ? [{ type: 'image', id: `option-${index + 1}-image`, asset: { uri: alternative.file }, alt: null }] : []),
    ],
  }));
  const correct = raw.correctAlternative || raw.gabarito || '';
  const responseKind = raw.response?.kind || raw.responseKind || (optionsList.length ? 'single_choice' : 'unclassified');
  const correctOptionIds = (Array.isArray(correct) ? correct : [correct])
    .map(value => String(value))
    .filter(value => optionsList.some(option => option.id === value));
  const requestedRightStatus = raw.rights?.status || options.rightsStatus;
  const rightStatus = LICENSE_STATUSES.has(requestedRightStatus) ? requestedRightStatus : 'PENDENTE';
  const id = String(raw.canonicalId || raw.id || `${sourceId}-${raw.year || raw.ano || 'sem-ano'}-${raw.index || raw.numero || 'sem-index'}`);
  const warnings = [];
  if (!raw.id && !(raw.year ?? raw.ano) && !(raw.index ?? raw.numero)) warnings.push('Registro sem identidade legada suficiente; ID derivado do provider.');
  if (raw.dificuldade && !['facil', 'media', 'dificil', 'easy', 'medium', 'hard'].includes(raw.dificuldade)) warnings.push('Dificuldade legada mantida fora do vocabulário conhecido.');
  if (requestedRightStatus && !LICENSE_STATUSES.has(requestedRightStatus)) warnings.push('Estado de direitos desconhecido; convertido para PENDENTE.');

  const value = {
    schemaVersion: QUESTION_SCHEMA_VERSION,
    id,
    aliases: [...(Array.isArray(raw.aliases) ? raw.aliases : []), ...legacyAlias(raw)],
    exam: {
      institution: { id: institutionId, name: raw.institution || raw.instituicao || options.institution || 'INEP' },
      examId,
      examName: raw.examName || raw.examType || raw.tipoProva || options.examName || raw.examLabel || 'ENEM',
      year: Number.isInteger(Number(raw.year ?? raw.ano)) && Number(raw.year ?? raw.ano) > 0 ? Number(raw.year ?? raw.ano) : null,
      edition: raw.edition ?? raw.edicao ?? null,
      phase: raw.phase ?? raw.fase ?? null,
      day: raw.day ?? raw.dia ?? null,
      questionNumber: raw.questionNumber ?? raw.index ?? raw.numero ?? null,
      booklet: raw.booklet || raw.caderno || (raw.cor ? { code: String(raw.cor), label: String(raw.cor) } : null),
      application: raw.aplicacao ?? null,
    },
    classification: {
      area: (raw.area || raw.classification?.area?.id) ? { scheme: 'meu-gabarito', id: taxonomyIdFor.area(raw.area || raw.classification.area.id) || String(raw.area || raw.classification.area.id), label: String(raw.area || raw.classification.area.label || raw.classification.area.id) } : null,
      subject: (raw.materia || raw.classification?.subject?.id) ? { scheme: 'meu-gabarito', id: taxonomyIdFor.subject(raw.materia || raw.classification.subject.id) || String(raw.materia || raw.classification.subject.id), label: String(raw.materia || raw.classification.subject.label || raw.classification.subject.id) } : null,
      subjects: refs(raw.classification?.subjects || raw.subjects, raw.materia, 'subject'),
      topic: (raw.topic || raw.classification?.topic?.id) ? { scheme: raw.topicScheme || raw.classification?.topic?.scheme || 'meu-gabarito', id: taxonomyIdFor.topic(raw.topic || raw.classification.topic.id) || String(raw.topic || raw.classification.topic.id), label: String(raw.topicLabel || raw.classification?.topic?.label || raw.topic || raw.classification.topic.id) } : null,
      topics: refs(raw.classification?.topics || raw.topics, raw.topic || raw.classification?.topic, 'topic'),
      subtopic: (raw.subtopic || raw.classification?.subtopic?.id) ? { scheme: raw.subtopicScheme || raw.classification?.subtopic?.scheme || 'meu-gabarito', id: taxonomyIdFor.subtopic(raw.subtopic || raw.classification.subtopic.id) || String(raw.subtopic || raw.classification.subtopic.id), label: String(raw.subtopicLabel || raw.classification?.subtopic?.label || raw.subtopic || raw.classification.subtopic.id) } : null,
      subtopics: refs(raw.classification?.subtopics || raw.subtopics, raw.subtopic || raw.classification?.subtopic, 'subtopic'),
      language: raw.language || raw.lingua || null,
      skills: refs(raw.classification?.skills || raw.skills || (raw.habilidadeTexto ? [{ scheme: 'inep', id: String(raw.habilidade || raw.competencia || 'legacy'), label: String(raw.habilidadeTexto) }] : [])),
      competencies: refs(raw.classification?.competencies || raw.competencies || (raw.competencia ? [String(raw.competencia)] : [])),
      prerequisites: uniqueIds(raw.classification?.prerequisites, raw.prerequisiteIds),
      tags: Array.isArray(raw.tags) ? [...raw.tags] : [],
      mappings: [],
    },
    prompt: { blocks: Array.isArray(raw.prompt?.blocks) ? raw.prompt.blocks : textBlocks(raw) },
    response: {
      kind: responseKind,
      instructions: raw.response?.instructions || raw.responseInstructions || null,
      ...(responseKind === 'single_choice' || responseKind === 'multiple_choice' ? { options: optionsList } : {}),
      expected: raw.response?.expected || (correctOptionIds.length
        ? { kind: responseKind === 'multiple_choice' ? 'multiple_choice' : 'single_choice', optionIds: correctOptionIds }
        : raw.numericAnswer != null
          ? { kind: 'numeric', value: raw.numericAnswer, tolerance: raw.tolerance ?? null, unit: raw.unit ?? null }
          : responseKind === 'essay'
            ? { kind: 'essay', rubricId: raw.rubricId || null }
            : { kind: 'unknown', note: correct ? `Gabarito legado não mapeado: ${String(correct)}` : 'Sem gabarito legado.' }),
      rubric: raw.rubric || null,
    },
    solution: raw.solution || {
      status: raw.resolution ? 'available' : 'not_reviewed',
      explanation: raw.resolution || null,
      steps: null,
      optionRationales: null,
    },
    pedagogy: {
      difficulty: {
        value: ({ facil: 'easy', media: 'medium', dificil: 'hard', easy: 'easy', medium: 'medium', hard: 'hard' })[raw.dificuldade] || 'unknown',
        source: raw.difficultySource || (raw.triB != null ? 'legacy-tri-b' : null),
        method: raw.triB != null ? 'legacy-tri-b; não é nota TRI' : null,
      },
      estimatedTimeSeconds: raw.estimatedTimeSeconds ?? null,
      prerequisiteIds: uniqueIds(raw.pedagogy?.prerequisiteIds, raw.prerequisiteIds),
      skills: raw.habilidadeTexto ? [{ scheme: 'inep', id: String(raw.habilidade || raw.competencia || 'legacy'), label: String(raw.habilidadeTexto) }] : [],
      metadata: {
        ...(raw.triB != null ? { legacyTriB: raw.triB } : {}),
        ...(raw.taxaAcerto != null ? { legacyTaxaAcerto: raw.taxaAcerto } : {}),
        ...(raw.competencia ? { legacyCompetencia: raw.competencia } : {}),
      },
    },
    provenance: {
      provider: { id: String(sourceId), version: raw.providerVersion || null },
      source: {
        owner: raw.sourceOwner || null,
        uri: raw.sourceUri || null,
        documentId: raw.sourceDocumentId || null,
        retrievedAt: raw.retrievedAt || null,
        contentFingerprint: raw.contentFingerprint || null,
        attribution: raw.attribution || null,
      },
      transformations: ['legacy-local-shape-adapted'],
    },
    rights: {
      status: rightStatus,
      licenseId: raw.rights?.licenseId || null,
      notes: raw.rights?.notes || null,
      termsUri: raw.rights?.termsUri || null,
      verifiedAt: raw.rights?.verifiedAt || null,
      restrictions: Array.isArray(raw.rights?.restrictions) ? [...raw.rights.restrictions] : [],
      attributionRequired: raw.rights?.attributionRequired ?? null,
    },
    lifecycle: {
      status: raw.lifecycle?.status || (raw.anulada ? 'annulled' : 'active'),
      supersedesId: raw.lifecycle?.supersedesId || null,
    },
  };

  const issues = validateCanonicalQuestion(value);
  if (issues.length) warnings.push(...issues.map(item => `${item.path}: ${item.message}`));
  return {
    value,
    sourceFormat: 'legacy-question',
    sourceKey: options.sourceKey || null,
    conversionStatus: issues.length ? 'partial' : warnings.length ? 'partial' : 'converted',
    warnings,
    raw,
  };
}

export function adaptLegacyStorageRecord(key, raw) {
  const base = { sourceFormat: 'legacy-localStorage', sourceKey: key, raw, warnings: [] };
  if (key === 'meu-gabarito-erros' && Array.isArray(raw)) {
    const items = raw.map(item => {
      const adapted = adaptLegacyQuestion(item?.q || {}, { sourceKey: key });
      return { ...adapted, record: { ...item, questionId: adapted.value?.id || null } };
    });
    return { ...base, value: items, conversionStatus: items.some(item => item.conversionStatus !== 'converted') ? 'partial' : 'converted' };
  }
  if (key === 'mg-hist' && Array.isArray(raw)) {
    return { ...base, value: raw.map(item => ({ ...item, questionAliases: Object.keys(item?.questoesPorId || {}) })), conversionStatus: 'partial', warnings: ['Histórico mantido integralmente; aliases existentes indexados, sem reescrever respostas.'] };
  }
  // Sessões, redações, favoritos e chaves futuras/desconhecidas permanecem intactos.
  return { ...base, value: raw, conversionStatus: 'converted' };
}
