import test from 'node:test';
import assert from 'node:assert/strict';
import { adaptLegacyQuestion } from '../app/lib/questoes/legacyAdapter.js';
import { normalizarQuestao } from '../app/lib/questoes/normalize.js';
import { isCanonicalQuestion, validateCanonicalQuestion } from '../app/lib/questoes/schema.js';
import { syntheticQuestions } from './fixtures/questions.js';

test('adapta questão objetiva sintética e guarda alias legado', () => {
  const adapted = adaptLegacyQuestion(syntheticQuestions.objective);
  assert.equal(adapted.conversionStatus, 'converted');
  assert.equal(adapted.value.response.kind, 'single_choice');
  assert.deepEqual(adapted.value.response.expected.optionIds, ['B']);
  assert.ok(adapted.value.aliases.some(alias => alias.value === 'synthetic-objective-1'));
  assert.equal(isCanonicalQuestion(adapted.value), true);
});

test('normalizador mantém campos usados pela UI junto ao contrato canônico', () => {
  const normalized = normalizarQuestao(syntheticQuestions.objective, { rightsStatus: 'PENDENTE' });
  assert.equal(normalized.correctAlternative, 'B');
  assert.equal(normalized.alternatives[1].letter, 'B');
  assert.equal(normalized.canonicalQuestion.id, 'synthetic-objective-1');
  assert.equal(normalized.canonicalQuestion.exam.questionNumber, 1);
  assert.equal(normalized.canonicalQuestion.exam.examName, 'FUVEST');
  assert.equal(normalized.canonicalQuestion.rights.status, 'PENDENTE');
});

test('adapta questão discursiva sem fabricar resposta ou nota', () => {
  const adapted = adaptLegacyQuestion(syntheticQuestions.essay);
  assert.equal(adapted.value.response.kind, 'essay');
  assert.deepEqual(adapted.value.response.expected, { kind: 'essay', rubricId: null });
  assert.equal(adapted.value.pedagogy.difficulty.value, 'unknown');
});

test('questão com imagem mantém imagem como bloco independente e ordenado', () => {
  const adapted = adaptLegacyQuestion(syntheticQuestions.image);
  assert.deepEqual(adapted.value.prompt.blocks.map(block => block.type), ['text', 'image']);
  assert.equal(adapted.value.prompt.blocks[1].asset.uri, 'fixture://grafico.svg');
});

test('imagem markdown mantém posição no enunciado legado sem duplicar arquivo', () => {
  const adapted = adaptLegacyQuestion({
    id: 'synthetic-inline-image', providerId: 'fixture',
    context: 'Antes. ![gráfico](fixture://inline.svg) Depois.',
    files: ['fixture://inline.svg'], alternatives: [{ letter: 'A', text: 'Opção' }], correctAlternative: 'A',
  });
  assert.deepEqual(adapted.value.prompt.blocks.map(block => block.type), ['text', 'image', 'text']);
  assert.equal(adapted.value.prompt.blocks[1].alt, 'gráfico');
});

test('registro sem alternativas não é classificado falsamente como discursivo', () => {
  const adapted = adaptLegacyQuestion({ id: 'synthetic-unclassified', providerId: 'fixture' });
  assert.equal(adapted.value.response.kind, 'unclassified');
  assert.deepEqual(adapted.value.response.expected, { kind: 'unknown', note: 'Sem gabarito legado.' });
});

test('contrato aceita tabela e fórmula como blocos sintéticos', () => {
  const adapted = adaptLegacyQuestion(syntheticQuestions.tableFormula);
  assert.equal(adapted.value.response.kind, 'numeric');
  assert.deepEqual(adapted.value.prompt.blocks.map(block => block.type), ['text', 'table', 'formula']);
  assert.deepEqual(validateCanonicalQuestion(adapted.value), []);
});

test('alternativas podem ter estrutura diferente de A-E e múltiplas corretas', () => {
  const adapted = adaptLegacyQuestion(syntheticQuestions.multipleChoice);
  assert.equal(adapted.value.response.kind, 'multiple_choice');
  assert.deepEqual(adapted.value.response.expected.optionIds, ['A', 'C']);
  assert.equal(adapted.value.response.options.length, 3);
});

test('schema reporta licença ou estrutura inválida sem lançar exceção na validação', () => {
  const invalid = { ...adaptLegacyQuestion(syntheticQuestions.objective).value, rights: { status: 'UNKNOWN' } };
  assert.ok(validateCanonicalQuestion(invalid).some(issue => issue.path === 'rights.status'));
});

test('contrato canônico conserva relações many-to-many e pré-requisitos pedagógicos', () => {
  const adapted = adaptLegacyQuestion({
    id: 'synthetic-topic-links', providerId: 'fixture',
    subjects: ['fisica', 'quimica'],
    topics: ['topic:matematica:geometria-espacial', 'topic:biologia:hereditariedade'],
    subtopics: ['subtopic:matematica:volume-solidos'],
    prerequisiteIds: ['concept:matematica:prisma'],
    alternatives: [{ letter: 'A', text: 'Opção' }], correctAlternative: 'A',
  });
  assert.deepEqual(adapted.value.classification.subjects.map(item => item.id), ['subject:fisica', 'subject:quimica']);
  assert.equal(adapted.value.classification.topics.length, 2);
  assert.deepEqual(adapted.value.pedagogy.prerequisiteIds, ['concept:matematica:prisma']);
  assert.deepEqual(validateCanonicalQuestion(adapted.value), []);
});
