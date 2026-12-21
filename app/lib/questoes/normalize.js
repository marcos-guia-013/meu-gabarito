import { adaptLegacyQuestion } from './legacyAdapter.js';

export function normalizarQuestao(raw = {}, contexto = {}) {
  if (!raw || typeof raw !== 'object') return null;

  const year = Number(raw.year ?? raw.ano ?? contexto.year);
  const institution = raw.institution || raw.instituicao || contexto.institution || 'INEP';
  const examType = raw.examType || raw.tipoProva || contexto.examType || 'ENEM';
  const sourceId = raw.fonte || raw.source || raw.providerId || contexto.sourceId || 'desconhecida';

  const legacy = {
    ...raw,
    id: raw.id || `${sourceId}-${year || 'sem-ano'}-${raw.index || 'sem-index'}`,
    index: raw.index ?? raw.numero ?? null,
    year: Number.isFinite(year) ? year : null,
    institution,
    examType,
    examLabel: raw.examLabel || `${institution} ${year || ''}`.trim(),
    source: sourceId,
    providerId: sourceId,
    alternatives: Array.isArray(raw.alternatives) ? raw.alternatives : [],
    correctAlternative: raw.correctAlternative || raw.gabarito || '',
    files: Array.isArray(raw.files) ? raw.files : [],
    rights: raw.rights || (contexto.rightsStatus ? {
      status: contexto.rightsStatus,
      licenseId: contexto.licenseId || null,
      notes: contexto.licenseNotes || null,
    } : undefined),
  };

  const adapted = adaptLegacyQuestion(legacy, {
    providerId: sourceId,
    institution,
    examId: examType,
    examName: examType,
    rightsStatus: contexto.rightsStatus,
  });

  return { ...legacy, canonicalQuestion: adapted.value };
}

export function normalizarQuestoes(rawQuestoes = [], contexto = {}) {
  return rawQuestoes
    .map(q => normalizarQuestao(q, contexto))
    .filter(Boolean);
}
