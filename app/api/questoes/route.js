import { embaralhar } from '../../lib/questoes/enemUtils.js';
import { obterExame, obterInstituicao } from '../../lib/questoes/catalogo.js';
import { normalizarQuestoes } from '../../lib/questoes/normalize.js';
import {
  buscarNoProvedor,
  obterProvedor,
  provedoresParaExame,
} from '../../lib/questoes/providers.js';
import { filtrarMaritacaLinhas } from '../../lib/questoes/providers/maritaca.js';
import { descendentesTaxonomia, localizarNoTaxonomia } from '../../lib/pedagogia/taxonomia.js';

export { filtrarMaritacaLinhas };

const AREAS = ['linguagens', 'ciencias-humanas', 'ciencias-natureza', 'matematica'];

export function ordemDasFontes({
  ano,
  fonte,
  area = '',
  materia = '',
  dificuldade = '',
  aplicacao = 'Regular',
  lingua = 'ingles',
  apenasIdioma = false,
  institutionId = 'inep',
  examId = 'enem',
}) {
  const providers = provedoresParaExame(institutionId, examId, ano);
  if (fonte && fonte !== 'auto') return providers.some(provider => provider.id === fonte) ? [fonte] : [];

  const available = providers.map(provider => provider.id);
  const knownOrder = ['atlas', 'enemdev', 'maritaca', 'hf-challenge'];
  const select = ids => [
    ...ids.filter(id => available.includes(id)),
    ...available.filter(id => !knownOrder.includes(id)),
  ];
  if (apenasIdioma) {
    return select(lingua === 'espanhol'
      ? ['atlas', 'enemdev']
      : ['atlas', 'enemdev', 'maritaca', 'hf-challenge']);
  }

  const espanholEmLinguagens = lingua === 'espanhol' && (area === 'linguagens' || area === 'misto');
  if ((dificuldade || aplicacao === 'Reaplicação') && available.includes('atlas')) {
    return select(['atlas', ...available.filter(id => id !== 'atlas')]);
  }
  if (materia && materia !== 'ingles' && materia !== 'espanhol') {
    return select(['enemdev', 'maritaca', 'hf-challenge', 'atlas', ...available]);
  }
  if (espanholEmLinguagens) return select(['atlas', 'enemdev', 'maritaca', 'hf-challenge']);
  if (ano >= 2024) return select(['atlas', 'maritaca', 'enemdev', 'hf-challenge']);
  return select(['enemdev', 'atlas', 'maritaca', 'hf-challenge', ...available]);
}

function erroApi(code, message, status, details = []) {
  return Response.json({ erro: message, code, retryable: status >= 500, detalhes: details }, { status });
}

function correspondeFiltro(value, expected) {
  if (expected == null || expected === '') return true;
  if (value == null || value === '') return false;
  return String(value).toLowerCase() === String(expected).toLowerCase();
}

export async function GET(req) {
  const p = new URL(req.url).searchParams;
  const legacyInstitution = p.get('institution') || p.get('instituicao') || 'INEP';
  const institution = obterInstituicao(p.get('institutionId') || legacyInstitution);
  if (!institution) return erroApi('INSTITUTION_UNKNOWN', 'Instituição não cadastrada.', 400);

  const examQuery = p.get('examId') || p.get('examType') || p.get('tipoProva') || 'ENEM';
  const exam = obterExame(examQuery, institution.id);
  if (!exam) return erroApi('EXAM_UNKNOWN', 'Exame não cadastrado para esta instituição.', 400);
  const hasRegisteredProvider = provedoresParaExame(institution.id, exam.id).length > 0;
  if (!exam.disponivel && !hasRegisteredProvider) {
    return erroApi('EXAM_UNAVAILABLE', 'Este exame está cadastrado, mas ainda não possui provedor de questões ativo.', 404);
  }

  const yearParam = p.get('ano') || p.get('year');
  const ano = yearParam ? Number(yearParam) : null;
  const area = p.get('area') || 'ciencias-natureza';
  const materiaParam = p.get('materia') || '';
  const fonte = p.get('fonte') || 'auto';
  const aplicacao = p.get('aplicacao') || 'Regular';
  const linguaParam = p.get('lingua') === 'espanhol' ? 'espanhol' : 'ingles';
  const apenasIdiomaParam = p.get('apenasIdioma') === '1' || p.get('apenasIdioma') === 'true';
  const materiaEhIdioma = area === 'linguagens' && ['ingles', 'espanhol'].includes(materiaParam);
  const apenasIdioma = apenasIdiomaParam || materiaEhIdioma;
  const lingua = materiaEhIdioma ? materiaParam : linguaParam;
  const materia = materiaEhIdioma ? '' : materiaParam;
  const dificuldade = p.get('dificuldade') || '';
  const phase = p.get('fase') || p.get('phase') || '';
  const day = p.get('dia') || p.get('day') || '';
  const edition = p.get('edicao') || p.get('edition') || '';
  const booklet = p.get('caderno') || p.get('booklet') || '';
  const subjectId = p.get('subjectId') || '';
  const topicQuery = p.get('topicId') || p.get('assunto') || '';
  const subtopicQuery = p.get('subtopicId') || p.get('subtopico') || '';
  const classificationFilter = p.get('classificacao') || '';
  const subject = subjectId ? localizarNoTaxonomia(subjectId, ['subject']) : null;
  const topicTypes = p.has('assunto') ? ['unit', 'topic', 'subtopic', 'concept'] : ['unit', 'topic'];
  const topic = topicQuery ? localizarNoTaxonomia(topicQuery, topicTypes) : null;
  const subtopic = subtopicQuery ? localizarNoTaxonomia(subtopicQuery, ['subtopic']) : null;
  if (subjectId && !subject) return erroApi('SUBJECT_UNKNOWN', 'Matéria não cadastrada na taxonomia.', 400);
  if (topicQuery && !topic) return erroApi('TOPIC_UNKNOWN', 'Assunto não cadastrado na taxonomia.', 400);
  if (subtopicQuery && !subtopic) return erroApi('SUBTOPIC_UNKNOWN', 'Subtópico não cadastrado na taxonomia.', 400);
  if (classificationFilter && !['classificadas', 'nao-classificadas'].includes(classificationFilter)) {
    return erroApi('CLASSIFICATION_INVALID', 'Filtro de classificação inválido.', 400);
  }
  const qtd = Math.min(45, Math.max(1, Number(p.get('qtd')) || 10));

  if (!Number.isInteger(ano) || ano <= 0) return erroApi('YEAR_REQUIRED', 'Informe um ano válido.', 400);
  if (exam.id === 'enem' && (ano < 2009 || ano > 2025)) {
    return erroApi('YEAR_UNSUPPORTED', 'Ano inválido para os provedores ENEM ativos. Escolha entre 2009 e 2025.', 400);
  }
  if (area !== 'misto' && !AREAS.includes(area)) return erroApi('AREA_INVALID', 'Área inválida.', 400);

  const fila = ordemDasFontes({
    ano, fonte, area, materia, dificuldade, aplicacao, lingua, apenasIdioma,
    institutionId: institution.id, examId: exam.id,
  });
  if (!fila.length) return erroApi('PROVIDER_UNAVAILABLE', 'Nenhum provedor ativo atende esta instituição, exame e ano.', 404);

  const errors = [];
  let hadResponse = false;
  for (let index = 0; index < fila.length; index++) {
    const providerId = fila[index];
    const provider = obterProvedor(providerId);
    try {
      const raw = await buscarNoProvedor(provider, {
        ano, year: ano, area, materia: subject ? '' : materia, lingua, apenasIdioma, aplicacao, dificuldade,
        institutionId: institution.id, examId: exam.id, phase, day, edition, booklet,
      });
      hadResponse = true;
      if (!raw.length) {
        errors.push({ providerId, code: 'NO_QUESTIONS', message: 'Nenhuma questão para os filtros informados.' });
        continue;
      }

      const normalized = normalizarQuestoes(raw, {
        year: ano,
        institution: provider.institution || institution.nome,
        institutionId: institution.id,
        examType: provider.examType || exam.id,
        examId: exam.id,
        examName: exam.nome,
        sourceId: providerId,
        rightsStatus: provider.rightsStatus || 'PENDENTE',
        licenseId: provider.licenseId || null,
        licenseNotes: provider.licenseNotes || null,
      });
      const filtered = normalized.filter(question => {
        const metadata = question.canonicalQuestion?.exam || {};
        const classification = question.canonicalQuestion?.classification || {};
        const subjectIds = [classification.subject?.id, ...(classification.subjects || []).map(item => item.id)];
        const topicIds = [classification.topic?.id, ...(classification.topics || []).map(item => item.id)];
        const subtopicIds = [classification.subtopic?.id, ...(classification.subtopics || []).map(item => item.id)];
        const hasPedagogicalClassification = subjectIds.some(Boolean) || topicIds.some(Boolean) || subtopicIds.some(Boolean);
        const topicAndChildIds = topic ? [topic.id, ...descendentesTaxonomia(topic.id).map(item => item.id)] : [];
        return (!subject || subjectIds.includes(subject.id)) &&
          (!topic || topicAndChildIds.some(id => topicIds.includes(id) || subtopicIds.includes(id))) &&
          (!subtopic || subtopicIds.includes(subtopic.id)) &&
          (classificationFilter !== 'classificadas' || hasPedagogicalClassification) &&
          (classificationFilter !== 'nao-classificadas' || !hasPedagogicalClassification) &&
          correspondeFiltro(metadata.phase, phase) &&
          correspondeFiltro(metadata.day, day) &&
          correspondeFiltro(metadata.edition, edition) &&
          correspondeFiltro(metadata.booklet?.code ?? metadata.booklet?.label ?? metadata.booklet, booklet);
      });
      if (!filtered.length) {
        errors.push({ providerId, code: 'NO_QUESTIONS', message: 'Nenhuma questão corresponde aos filtros de fase, dia, edição ou caderno.' });
        continue;
      }

      const first = raw[0];
      const aviso = [];
      if (index > 0) aviso.push(`A fonte preferencial não retornou questões; usando ${first.fonteLabel || provider.label}.`);
      if (providerId === 'atlas' && materia) aviso.push('Filtro de matéria no Atlas ENEM é aproximado, baseado na descrição da habilidade INEP.');
      return Response.json({
        questoes: embaralhar(filtered).slice(0, qtd),
        totalDisponivel: filtered.length,
        institutionId: institution.id,
        examId: exam.id,
        ano,
        edicao: edition || null,
        fase: phase || null,
        dia: day || null,
        caderno: booklet || null,
        subjectId: subject?.id || null,
        topicId: topic?.id || null,
        subtopicId: subtopic?.id || null,
        fonteUsada: providerId,
        fonteLabel: first.fonteLabel || provider.label,
        aplicacaoUsada: first.aplicacao || aplicacao,
        corCaderno: first.cor || '',
        fallback: index > 0,
        aviso: aviso.join(' '),
        providerErrors: errors,
      });
    } catch (error) {
      errors.push({
        providerId,
        code: error?.code || 'PROVIDER_UNAVAILABLE',
        message: error instanceof Error ? error.message : 'Falha desconhecida no provedor.',
      });
    }
  }

  if (!hadResponse && errors.length && errors.every(item => item.code !== 'NO_QUESTIONS')) {
    return erroApi('PROVIDERS_UNAVAILABLE', 'Os provedores selecionados estão indisponíveis no momento.', 503, errors);
  }
  const taxonomyFilterActive = !!subject || !!topic || !!subtopic || classificationFilter === 'classificadas';
  return erroApi(
    'NO_QUESTIONS',
    taxonomyFilterActive
      ? 'Ainda não há questões com essa classificação confirmada. Nenhuma associação foi presumida.'
      : 'Não encontramos questões para esta combinação de filtros.',
    404,
    errors
  );
}
