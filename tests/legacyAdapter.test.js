import test from 'node:test';
import assert from 'node:assert/strict';
import { adaptLegacyQuestion, adaptLegacyStorageRecord } from '../app/lib/questoes/legacyAdapter.js';
import { legacyRecords } from './fixtures/questions.js';

test('adaptação de questão conserva objeto original, ID e gabarito legado', () => {
  const raw = legacyRecords.error[0].q;
  const adapted = adaptLegacyQuestion(raw);
  assert.deepEqual(adapted.raw, raw);
  assert.equal(adapted.value.id, raw.id);
  assert.deepEqual(adapted.value.aliases[0], { namespace: 'enemdev', value: raw.id });
  assert.deepEqual(adapted.value.response.expected.optionIds, ['A']);
});

test('caderno de erros mantém nota e resposta marcada ao adaptar questão', () => {
  const adapted = adaptLegacyStorageRecord('meu-gabarito-erros', legacyRecords.error);
  assert.equal(adapted.value[0].record.nota, 'Rever conceito');
  assert.equal(adapted.value[0].record.marcada, 'B');
  assert.equal(adapted.value[0].record.questionId, '2019-enemdev-7');
});

test('histórico mantém métricas e IDs antigos sem reescrever respostas', () => {
  const adapted = adaptLegacyStorageRecord('mg-hist', legacyRecords.history);
  assert.deepEqual(adapted.value[0].questoesPorId, legacyRecords.history[0].questoesPorId);
  assert.deepEqual(adapted.value[0].questionAliases, ['2019-enemdev-7']);
  assert.equal(adapted.value[0].sessaoId, 'sessao-legada');
});

test('sessão, favoritos e chaves desconhecidas permanecem intactos', () => {
  for (const [key, value] of [
    ['meu-gabarito-sessao-ativa', legacyRecords.session],
    ['mg-favoritos', legacyRecords.favorites],
    ['meu-gabarito-favoritos', legacyRecords.favorites],
    ['mg-redacoes', ['2026-12-21']],
    ['mg-redacao', 'Rascunho sintético'],
    ['mg-feitos', { '2026-12-21|0': true }],
    ['meu-gabarito-futura-chave', { keep: true }],
    ['backup-file', { 'mg-hist': legacyRecords.history, 'mg-favoritos': legacyRecords.favorites }],
  ]) {
    const adapted = adaptLegacyStorageRecord(key, value);
    assert.deepEqual(adapted.value, value);
    assert.deepEqual(adapted.raw, value);
  }
});
